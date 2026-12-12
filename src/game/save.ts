/**
 * Saves live in the browser's localStorage, on this device only (no accounts).
 *
 * Two separate records:
 * - the day in progress, rewritten after every action and cleared when the day ends;
 * - lasting stats (best score, days played...), updated once per finished day.
 *
 * Everything that touches data is a pure function so it can be tested; the
 * small load/save wrappers at the bottom are the only code that touches storage.
 */
import { AVATAR_IDS } from "../art/customers";
import { ITEMS, TEMPLATES, type GameState } from "./state";
import type { Scenario, ScoreResult } from "./types";

// v3 (M2): the day is a whole open shop: clock, counter, upcoming customers.
export const DAY_KEY = "toko-day-v3";
export const STATS_KEY = "toko-stats-v1";

/** The day as stored: the game state itself, plus a version number. */
export type SavedDay = { v: 3; state: GameState };

export function toSavedDay(state: GameState): SavedDay | null {
  return state.phase === "open" ? { v: 3, state } : null;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;
const isStr = (x: unknown): x is string => typeof x === "string";
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** An order is usable if it came from a template we still have and only asks for items we still sell. */
function isOrder(o: unknown, templateIds: Set<string>, itemIds: Set<string>): o is Scenario {
  if (!isObj(o) || !isStr(o.id) || !templateIds.has(o.id)) return false;
  if (!isStr(o.customer) || !isStr(o.request) || !isStr(o.plainRequest)) return false;
  if (!AVATAR_IDS.includes(o.avatar as never)) return false;
  if (!Array.isArray(o.slots) || o.slots.length === 0) return false;
  const slotsOk = o.slots.every(
    (s: unknown) =>
      isObj(s) &&
      Array.isArray(s.accept) &&
      s.accept.every((id: unknown) => isStr(id) && itemIds.has(id)) &&
      typeof s.qty === "number" &&
      s.qty >= 1,
  );
  if (!slotsOk) return false;
  if (!Array.isArray(o.forgotten) || !o.forgotten.every((id: unknown) => isStr(id) && itemIds.has(id))) return false;
  return isObj(o.lines) && isStr(o.lines.happy) && isStr(o.lines.okay) && isStr(o.lines.annoyed);
}

const isResult = (r: unknown): r is ScoreResult =>
  isObj(r) && typeof r.total === "number" && ["happy", "okay", "annoyed"].includes(r.reaction as string);

const isBasket = (b: unknown, itemIds: Set<string>) =>
  isObj(b) && Object.entries(b).every(([id, q]) => itemIds.has(id) && typeof q === "number" && q >= 1);

const CONFIG_KEYS = ["lengthMs", "maxAtCounter", "patienceMs", "patiencePerSlotMs", "gapStartMs", "gapEndMs"];

/**
 * Turns stored data back into a game state, or null if it is damaged or no
 * longer matches the game's data (e.g. a request or item was removed).
 * A loaded day starts paused, so the player can get their bearings before
 * the customers' patience starts running again.
 */
export function fromSavedDay(raw: unknown, now: number): GameState | null {
  if (!isObj(raw) || raw.v !== 3 || !isObj(raw.state)) return null;
  const s = raw.state;
  if (s.phase !== "open") return null;
  const templateIds = new Set(TEMPLATES.map((t) => t.id));
  const itemIds = new Set(ITEMS.map((i) => i.id));
  const order = (o: unknown) => isOrder(o, templateIds, itemIds);

  for (const k of ["dayId", "day", "nextIndex", "nextArrivalAt", "clock", "nextUid"]) if (!isNum(s[k])) return null;
  if (!isObj(s.config) || !CONFIG_KEYS.every((k) => isNum((s.config as Record<string, unknown>)[k]))) return null;
  if (!Array.isArray(s.upcoming) || !s.upcoming.every(order)) return null;
  if (!Array.isArray(s.gaps) || !s.gaps.every(isNum)) return null;
  if ((s.nextIndex as number) > s.upcoming.length) return null;
  if (!Array.isArray(s.log) || !s.log.every((e) => isObj(e) && order(e.order) && (e.result === null || isResult(e.result))))
    return null;
  if (!Array.isArray(s.counter)) return null;
  const customersOk = s.counter.every(
    (c) =>
      isObj(c) &&
      isNum(c.uid) &&
      order(c.order) &&
      isNum(c.arrivedAt) &&
      isNum(c.patienceMs) &&
      isBasket(c.basket, itemIds) &&
      typeof c.usedHint === "boolean" &&
      (c.doneAt === undefined || isNum(c.doneAt)),
  );
  if (!customersOk) return null;
  if (s.activeUid !== null && !isNum(s.activeUid)) return null;

  return { ...(s as GameState), paused: true, lastTick: now };
}

/** What the title screen needs to offer "Lanjutkan hari". */
export function dayPreview(day: GameState) {
  return {
    timeLeft: Math.max(0, day.config.lengthMs - day.clock),
    served: day.log.length,
    score: day.log.reduce((sum, e) => sum + (e.result?.total ?? 0), 0),
  };
}

export type Stats = {
  bestScore: number;
  daysPlayed: number;
  customersServed: number;
  happyCustomers: number;
  /** The last day recorded, so a day is never counted twice. */
  lastDayId: number;
  /** Requests used on the last finished day, so the next day can avoid them. */
  lastRequests: string[];
};

export const emptyStats: Stats = {
  bestScore: 0,
  daysPlayed: 0,
  customersServed: 0,
  happyCustomers: 0,
  lastDayId: 0,
  lastRequests: [],
};

export function parseStats(raw: unknown): Stats {
  if (!isObj(raw)) return emptyStats;
  const num = (k: keyof Stats) => (typeof raw[k] === "number" && (raw[k] as number) >= 0 ? (raw[k] as number) : 0);
  return {
    bestScore: num("bestScore"),
    daysPlayed: num("daysPlayed"),
    customersServed: num("customersServed"),
    happyCustomers: num("happyCustomers"),
    lastDayId: num("lastDayId"),
    lastRequests: Array.isArray(raw.lastRequests) ? raw.lastRequests.filter(isStr) : [],
  };
}

/** Adds a finished day to the stats. Recording the same day twice changes nothing. */
export function recordDay(
  stats: Stats,
  dayId: number,
  /** One entry per customer; null = walked out unserved. */
  results: (ScoreResult | null)[],
  requests: string[] = [],
): { stats: Stats; changed: boolean; newBest: boolean } {
  if (stats.lastDayId === dayId) return { stats, changed: false, newBest: false };
  const score = results.reduce((s, r) => s + (r?.total ?? 0), 0);
  const newBest = score > stats.bestScore;
  return {
    changed: true,
    newBest,
    stats: {
      bestScore: Math.max(stats.bestScore, score),
      daysPlayed: stats.daysPlayed + 1,
      customersServed: stats.customersServed + results.length,
      happyCustomers: stats.happyCustomers + results.filter((r) => r?.reaction === "happy").length,
      lastDayId: dayId,
      lastRequests: requests,
    },
  };
}

// ---- storage wrappers: storage can be blocked (private mode), so every call is guarded ----

function read(key: string): unknown {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the game keeps working, it just won't remember
  }
}

export const loadDay = (now: number) => fromSavedDay(read(DAY_KEY), now);
export const saveDay = (state: GameState) => write(DAY_KEY, toSavedDay(state));
export const clearDay = () => write(DAY_KEY, null);
export const loadStats = () => parseStats(read(STATS_KEY));
export const saveStats = (stats: Stats) => write(STATS_KEY, stats);
