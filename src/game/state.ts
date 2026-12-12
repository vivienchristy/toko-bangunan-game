/**
 * The game is a small state machine: it is always in exactly one `phase`,
 * and only the actions below can move it to another. Components never
 * change state directly; they dispatch actions to `reducer`.
 *
 *   title --START/LOAD--> open --(time up and counter empty)--> summary --START--> open
 *   open | summary --QUIT--> title
 *
 * While the shop is open, the screen sends a TICK many times a second. Each
 * tick moves the game clock forward (unless paused) and runs the shop:
 * customers arrive, lose patience, walk out, or leave after being served.
 * This is the "game loop": time passes in small steps, and every step
 * updates the world by the same rules.
 */
import { complaintFor, problemsIn } from "./complaint";
import itemsData from "../data/items.json";
import scenariosData from "../data/scenarios.json";
import { AVATAR_IDS, type AvatarId } from "../art/customers";
import { recast } from "./orders";
import { patienceFor, planDay, type DayConfig, type DayPlan } from "./rush";
import { scoreOrder } from "./scoring";
import type { Basket, Item, Scenario, ScenarioTemplate, ScoreResult } from "./types";

export const ITEMS = itemsData as Item[];
export const TEMPLATES = scenariosData as unknown as ScenarioTemplate[];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;

/** How long a served customer stays to react before walking off. */
export const REACT_MS = 2_200;
/** The "..." beat after handing over, before the customer reacts. */
export const BEAT_MS = 600;
/** Longest step one tick may take; a phone waking from sleep shouldn't fast-forward the shop. */
export const MAX_STEP_MS = 500;

export type Phase = "title" | "open" | "summary";

export type Customer = {
  /** Unique within the day; React keys and selection use it. */
  uid: number;
  order: Scenario;
  arrivedAt: number;
  patienceMs: number;
  basket: Basket;
  usedHint: boolean;
  /** How many times they handed the bag back, and what they said the last time. */
  wrongTries?: number;
  complaint?: { text: string; at: number };
  /** Set once the customer is done: served (with a result) or walked out (result null). */
  doneAt?: number;
  result?: ScoreResult | null;
};

/** One line of the day's record: null result = walked out unserved. */
export type LogEntry = { order: Scenario; result: ScoreResult | null };

export type GameState = {
  phase: Phase;
  /** Identifies one play-through of a day (when it started), so records count it once. */
  dayId: number;
  day: number;
  config: DayConfig;
  /** Customers still to come, in order, and the gap after each arrival. */
  upcoming: Scenario[];
  gaps: number[];
  nextIndex: number;
  nextArrivalAt: number;
  /** Game clock: ms of open-shop time. */
  clock: number;
  /** Wall time of the last tick, to measure how far to move the clock. */
  lastTick: number;
  paused: boolean;
  counter: Customer[];
  activeUid: number | null;
  nextUid: number;
  log: LogEntry[];
};

export type Action =
  | { type: "START"; plan: DayPlan; day: number; now: number }
  | { type: "LOAD"; state: GameState }
  | { type: "TICK"; now: number }
  | { type: "SELECT"; uid: number }
  | { type: "ADD"; itemId: string }
  | { type: "REMOVE"; itemId: string }
  | { type: "HINT" }
  | { type: "SUBMIT" }
  | { type: "PAUSE" }
  | { type: "RESUME"; now: number }
  | { type: "QUIT" };

const EMPTY_CONFIG: DayConfig = {
  lengthMs: 0,
  maxAtCounter: 0,
  patienceMs: 0,
  patiencePerSlotMs: 0,
  gapStartMs: 0,
  gapEndMs: 0,
};

export const initialState: GameState = {
  phase: "title",
  dayId: 0,
  day: 1,
  config: EMPTY_CONFIG,
  upcoming: [],
  gaps: [],
  nextIndex: 0,
  nextArrivalAt: 0,
  clock: 0,
  lastTick: 0,
  paused: false,
  counter: [],
  activeUid: null,
  nextUid: 1,
  log: [],
};

// ---- helpers ----

export const isWaiting = (c: Customer) => c.doneAt === undefined;
export const isClosed = (s: GameState) => s.clock >= s.config.lengthMs;
export const timeLeft = (s: GameState) => Math.max(0, s.config.lengthMs - s.clock);
export const dayScore = (s: GameState) => s.log.reduce((sum, e) => sum + (e.result?.total ?? 0), 0);
export const activeCustomer = (s: GameState) => s.counter.find((c) => c.uid === s.activeUid && isWaiting(c));
/** 1 = full patience, 0 = about to walk out. */
/** Patience a customer loses each time they have to hand the bag back. */
export const WRONG_PATIENCE_MS = 8000;

export const patienceLeft = (c: Customer, clock: number) =>
  Math.max(0, Math.min(1, 1 - (clock - c.arrivedAt) / c.patienceMs));

/** Keep serving the current customer; otherwise whoever has waited longest. */
function nextActive(counter: Customer[], current: number | null): number | null {
  const waiting = counter.filter(isWaiting);
  if (waiting.some((c) => c.uid === current)) return current;
  return waiting[0]?.uid ?? null;
}

function updateActive(s: GameState, fn: (c: Customer) => Customer): GameState {
  const c = activeCustomer(s);
  if (!c || s.paused || s.phase !== "open") return s;
  return { ...s, counter: s.counter.map((x) => (x.uid === c.uid ? fn(x) : x)) };
}

/** A customer steps up to the counter, as a face nobody else at the counter has. */
function arrive(s: GameState): GameState {
  let order = s.upcoming[s.nextIndex];
  const taken = new Set<AvatarId>(s.counter.map((c) => c.order.avatar));
  if (taken.has(order.avatar)) {
    const free = AVATAR_IDS.filter((a) => !taken.has(a));
    const tpl = TEMPLATES.find((t) => t.id === order.id);
    const fitting = free.filter((a) => !tpl?.who || tpl.who.includes(a));
    order = recast(order, fitting[0] ?? free[0], s.nextUid);
  }
  const customer: Customer = {
    uid: s.nextUid,
    order,
    arrivedAt: s.clock,
    patienceMs: patienceFor(order, s.config),
    basket: {},
    usedHint: false,
  };
  const counter = [...s.counter, customer];
  return {
    ...s,
    counter,
    nextUid: s.nextUid + 1,
    nextIndex: s.nextIndex + 1,
    nextArrivalAt: s.clock + (s.gaps[s.nextIndex] ?? 0),
    activeUid: nextActive(counter, s.activeUid),
  };
}

/** One step of the game loop. */
function step(s: GameState, dt: number): GameState {
  const clock = s.clock + dt;
  let log = s.log;

  // Walk-outs: waiting customers whose patience ran out.
  let counter = s.counter.map((c) => {
    if (isWaiting(c) && clock - c.arrivedAt >= c.patienceMs) {
      log = [...log, { order: c.order, result: null }];
      return { ...c, doneAt: clock, result: null };
    }
    return c;
  });
  // Done customers leave the counter once they've had a moment to react.
  counter = counter.filter((c) => isWaiting(c) || clock - c.doneAt! < REACT_MS);

  let next: GameState = {
    ...s,
    clock,
    log,
    counter,
    activeUid: nextActive(counter, s.activeUid),
  };

  // Arrivals: while the shop takes customers and there is room. Someone comes when
  // their time is due, or right away if nobody is left waiting: the counter is never idle.
  const open = clock < next.config.lengthMs;
  const waiting = counter.filter(isWaiting).length;
  const due = clock >= next.nextArrivalAt || waiting === 0;
  const someoneLeft = next.nextIndex < next.upcoming.length;
  if (open && someoneLeft && due && waiting < next.config.maxAtCounter) next = arrive(next);

  // Closing: time is up (or nobody else is coming) and the counter is empty.
  const nobodyLeft = next.nextIndex >= next.upcoming.length;
  if ((!open || nobodyLeft) && next.counter.length === 0) next = { ...next, phase: "summary" };
  return next;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "START": {
      const { config, orders, gaps } = action.plan;
      return step(
        {
          ...initialState,
          phase: "open",
          dayId: action.now,
          day: action.day,
          config,
          upcoming: orders,
          gaps,
          lastTick: action.now,
        },
        0,
      );
    }

    case "LOAD":
      return action.state;

    case "TICK": {
      if (state.phase !== "open") return state;
      if (state.paused) return { ...state, lastTick: action.now };
      const dt = Math.max(0, Math.min(MAX_STEP_MS, action.now - state.lastTick));
      return { ...step(state, dt), lastTick: action.now };
    }

    case "SELECT": {
      if (state.phase !== "open" || state.paused) return state;
      const c = state.counter.find((x) => x.uid === action.uid);
      return c && isWaiting(c) ? { ...state, activeUid: c.uid } : state;
    }

    case "ADD":
      return updateActive(state, (c) => ({
        ...c,
        basket: {
          ...c.basket,
          [action.itemId]: (c.basket[action.itemId] ?? 0) + 1,
        },
      }));

    case "REMOVE":
      return updateActive(state, (c) => {
        const basket = { ...c.basket };
        const qty = (basket[action.itemId] ?? 0) - 1;
        if (qty > 0) basket[action.itemId] = qty;
        else delete basket[action.itemId];
        return { ...c, basket };
      });

    case "HINT":
      return updateActive(state, (c) => ({ ...c, usedHint: true }));

    case "SUBMIT": {
      const c = activeCustomer(state);
      if (!c || state.paused || state.phase !== "open" || Object.keys(c.basket).length === 0) return state;
      const result = scoreOrder(c.order, c.basket, {
        seconds: (state.clock - c.arrivedAt) / 1000,
        usedHint: c.usedHint,
        wrongTries: c.wrongTries ?? 0,
      });
      // Not right: they hand the bag back, say what's wrong, and wait (a bit less patiently).
      if (problemsIn(result).length > 0) {
        const tries = (c.wrongTries ?? 0) + 1;
        return updateActive(state, (x) => ({
          ...x,
          wrongTries: tries,
          complaint: { text: complaintFor(result, tries), at: state.clock },
          patienceMs: x.patienceMs - WRONG_PATIENCE_MS,
        }));
      }
      const counter = state.counter.map((x) => (x.uid === c.uid ? { ...x, doneAt: state.clock, result } : x));
      return {
        ...state,
        counter,
        log: [...state.log, { order: c.order, result }],
        activeUid: nextActive(counter, null),
      };
    }

    case "PAUSE":
      return state.phase === "open" && !state.paused ? { ...state, paused: true } : state;

    case "RESUME":
      return state.paused ? { ...state, paused: false, lastTick: action.now } : state;

    case "QUIT":
      return state.phase === "title" ? state : initialState;
  }
}

/** A fresh day of customers for day number `day`, avoiding yesterday's requests where possible. */
export const newDay = (day: number, yesterday: string[] = []) => planDay(TEMPLATES, day, Math.random, yesterday);
