/**
 * The game is a small state machine: it is always in exactly one `phase`,
 * and only the actions below can move it to another. Components never
 * change state directly; they dispatch actions to `reducer`.
 *
 *   title --START--> serving --SUBMIT--> result --NEXT--> serving ... --NEXT--> summary --START--> serving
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
  /** Scenario ids in the order they are played this run. */
  queue: string[];
  index: number;
  basket: Basket;
  usedHint: boolean;
  startedAt: number;
  results: ScoreResult[];
};

export type Action =
  | { type: "START"; queue: string[]; now: number }
  | { type: "ADD"; itemId: string }
  | { type: "REMOVE"; itemId: string }
  | { type: "HINT" }
  | { type: "SUBMIT"; now: number }
  | { type: "NEXT"; now: number };

export const initialState: GameState = {
  phase: "title",
  queue: [],
  index: 0,
  basket: {},
  usedHint: false,
  startedAt: 0,
  results: [],
};

const freshOrder = (now: number) => ({ basket: {}, usedHint: false, startedAt: now });

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "START":
      return { ...initialState, phase: "serving", queue: action.queue, ...freshOrder(action.now) };

    case "ADD": {
      if (state.phase !== "serving") return state;
      const qty = (state.basket[action.itemId] ?? 0) + 1;
      return { ...state, basket: { ...state.basket, [action.itemId]: qty } };
    }

    case "REMOVE": {
      if (state.phase !== "serving") return state;
      const basket = { ...state.basket };
      const qty = (basket[action.itemId] ?? 0) - 1;
      if (qty > 0) basket[action.itemId] = qty;
      else delete basket[action.itemId];
      return { ...state, basket };
    }

    case "HINT":
      return state.phase === "serving" ? { ...state, usedHint: true } : state;

    case "SUBMIT": {
      if (state.phase !== "serving" || Object.keys(state.basket).length === 0) return state;
      const scenario = scenarioById(state.queue[state.index]);
      const result = scoreOrder(scenario, state.basket, {
        seconds: (action.now - state.startedAt) / 1000,
        usedHint: state.usedHint,
      });
      return { ...state, phase: "result", results: [...state.results, result] };
    }

    case "NEXT": {
      if (state.phase !== "result") return state;
      const index = state.index + 1;
      if (index >= state.queue.length) return { ...state, phase: "summary" };
      return { ...state, phase: "serving", index, ...freshOrder(action.now) };
    }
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
