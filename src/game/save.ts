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

// v2: the day stores full orders (customer, wording, quantities), not just scenario ids.
export const DAY_KEY = "toko-day-v2";
export const STATS_KEY = "toko-stats-v1";

/** The day as stored. The clock is saved as elapsed time, so the timer survives a reload fairly. */
export type SavedDay = {
  v: 2;
  savedAt: number;
  elapsedMs: number;
  dayId: number;
  phase: "serving" | "result";
  queue: Scenario[];
  index: number;
  basket: Record<string, number>;
  usedHint: boolean;
  results: ScoreResult[];
};

export function toSavedDay(state: GameState, now: number): SavedDay | null {
  if (state.phase !== "serving" && state.phase !== "result") return null;
  const clock = state.paused ? state.pausedAt : now;
  return {
    v: 2,
    savedAt: now,
    elapsedMs: Math.max(0, clock - state.startedAt),
    dayId: state.dayId,
    phase: state.phase,
    queue: state.queue,
    index: state.index,
    basket: state.basket,
    usedHint: state.usedHint,
    results: state.results,
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;
const isStr = (x: unknown): x is string => typeof x === "string";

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

/**
 * Turns stored data back into a game state, or null if it is damaged or no
 * longer matches the game's data (e.g. a scenario was removed).
 * A loaded day always starts unpaused, with the order timer where it stopped.
 */
export function fromSavedDay(raw: unknown, now: number): GameState | null {
  if (!isObj(raw) || raw.v !== 2) return null;
  const { phase, queue, index, basket, results, elapsedMs, dayId, usedHint } = raw;
  if (phase !== "serving" && phase !== "result") return null;
  if (!Array.isArray(queue) || queue.length === 0) return null;
  const templateIds = new Set(TEMPLATES.map((t) => t.id));
  const itemIds = new Set(ITEMS.map((i) => i.id));
  if (!queue.every((o) => isOrder(o, templateIds, itemIds))) return null;
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= queue.length) return null;
  if (!isObj(basket)) return null;
  for (const [id, qty] of Object.entries(basket)) {
    if (!itemIds.has(id) || typeof qty !== "number" || qty < 1) return null;
  }
  if (!Array.isArray(results) || !results.every(isResult)) return null;
  if (results.length !== (phase === "result" ? index + 1 : index)) return null;
  if (typeof elapsedMs !== "number" || elapsedMs < 0) return null;

  return {
    phase,
    dayId: typeof dayId === "number" ? dayId : now,
    queue: queue as Scenario[],
    index,
    basket: basket as Record<string, number>,
    usedHint: usedHint === true,
    startedAt: now - elapsedMs,
    paused: false,
    pausedAt: 0,
    results,
  };
}

/** What the title screen needs to offer "Lanjutkan hari". */
export function dayPreview(day: GameState) {
  return {
    position: day.index + 1,
    count: day.queue.length,
    score: day.results.reduce((s, r) => s + r.total, 0),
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
  results: ScoreResult[],
  requests: string[] = [],
): { stats: Stats; changed: boolean; newBest: boolean } {
  if (stats.lastDayId === dayId) return { stats, changed: false, newBest: false };
  const score = results.reduce((s, r) => s + r.total, 0);
  const newBest = score > stats.bestScore;
  return {
    changed: true,
    newBest,
    stats: {
      bestScore: Math.max(stats.bestScore, score),
      daysPlayed: stats.daysPlayed + 1,
      customersServed: stats.customersServed + results.length,
      happyCustomers: stats.happyCustomers + results.filter((r) => r.reaction === "happy").length,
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
export const saveDay = (state: GameState, now: number) => write(DAY_KEY, toSavedDay(state, now));
export const clearDay = () => write(DAY_KEY, null);
export const loadStats = () => parseStats(read(STATS_KEY));
export const saveStats = (stats: Stats) => write(STATS_KEY, stats);
