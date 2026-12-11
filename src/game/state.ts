/**
 * The game is a small state machine: it is always in exactly one `phase`,
 * and only the actions below can move it to another. Components never
 * change state directly; they dispatch actions to `reducer`.
 *
 *   title --START--> serving --SUBMIT--> result --NEXT--> serving ... --NEXT--> summary --START--> serving
 *   title --LOAD--> serving | result          (continue a saved day)
 *   serving | result | summary --QUIT--> title
 *
 * `paused` sits on top of serving/result: while paused, every gameplay action
 * is ignored, and RESUME shifts `startedAt` so paused time never counts
 * against the speed bonus.
 */
import itemsData from "../data/items.json";
import scenariosData from "../data/scenarios.json";
import { scoreOrder } from "./scoring";
import type { Basket, Item, Scenario, ScoreResult } from "./types";

export const ITEMS = itemsData as Item[];
export const SCENARIOS = scenariosData as unknown as Scenario[];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;
export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)!;

export type Phase = "title" | "serving" | "result" | "summary";

export type GameState = {
  phase: Phase;
  /** Identifies one play-through of a day (the time it started), so records count it once. */
  dayId: number;
  /** Scenario ids in the order they are played this run. */
  queue: string[];
  index: number;
  basket: Basket;
  usedHint: boolean;
  /** When the current order started, shifted forward by any paused time. */
  startedAt: number;
  paused: boolean;
  pausedAt: number;
  results: ScoreResult[];
};

export type Action =
  | { type: "START"; queue: string[]; now: number }
  | { type: "LOAD"; state: GameState }
  | { type: "ADD"; itemId: string }
  | { type: "REMOVE"; itemId: string }
  | { type: "HINT" }
  | { type: "SUBMIT"; now: number }
  | { type: "NEXT"; now: number }
  | { type: "PAUSE"; now: number }
  | { type: "RESUME"; now: number }
  | { type: "QUIT" };

export const initialState: GameState = {
  phase: "title",
  dayId: 0,
  queue: [],
  index: 0,
  basket: {},
  usedHint: false,
  startedAt: 0,
  paused: false,
  pausedAt: 0,
  results: [],
};

const freshOrder = (now: number) => ({ basket: {}, usedHint: false, startedAt: now });
const inDay = (s: GameState) => s.phase === "serving" || s.phase === "result";
const playable = (s: GameState) => s.phase === "serving" && !s.paused;

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "START":
      return {
        ...initialState,
        phase: "serving",
        dayId: action.now,
        queue: action.queue,
        ...freshOrder(action.now),
      };

    case "LOAD":
      return action.state;

    case "ADD": {
      if (!playable(state)) return state;
      const qty = (state.basket[action.itemId] ?? 0) + 1;
      return { ...state, basket: { ...state.basket, [action.itemId]: qty } };
    }

    case "REMOVE": {
      if (!playable(state)) return state;
      const basket = { ...state.basket };
      const qty = (basket[action.itemId] ?? 0) - 1;
      if (qty > 0) basket[action.itemId] = qty;
      else delete basket[action.itemId];
      return { ...state, basket };
    }

    case "HINT":
      return playable(state) ? { ...state, usedHint: true } : state;

    case "SUBMIT": {
      if (!playable(state) || Object.keys(state.basket).length === 0) return state;
      const scenario = scenarioById(state.queue[state.index]);
      const result = scoreOrder(scenario, state.basket, {
        seconds: (action.now - state.startedAt) / 1000,
        usedHint: state.usedHint,
      });
      return { ...state, phase: "result", results: [...state.results, result] };
    }

    case "NEXT": {
      if (state.phase !== "result" || state.paused) return state;
      const index = state.index + 1;
      if (index >= state.queue.length) return { ...state, phase: "summary" };
      return { ...state, phase: "serving", index, ...freshOrder(action.now) };
    }

    case "PAUSE":
      if (!inDay(state) || state.paused) return state;
      return { ...state, paused: true, pausedAt: action.now };

    case "RESUME":
      if (!state.paused) return state;
      return {
        ...state,
        paused: false,
        startedAt: state.startedAt + (action.now - state.pausedAt),
        pausedAt: 0,
      };

    case "QUIT":
      return state.phase === "title" ? state : initialState;
  }
}

export function shuffledScenarioIds(): string[] {
  const ids = SCENARIOS.map((s) => s.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
