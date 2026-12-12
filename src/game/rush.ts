/**
 * How busy a day is. M2 turns the shop into a "rush": a timed day where
 * customers arrive on their own, wait at the counter with a patience meter,
 * and leave if nobody serves them in time.
 *
 * All timing uses the game clock (milliseconds of open-shop time), not the
 * wall clock, so pausing simply stops the clock.
 */
import { buildDay, type Rng } from "./orders";
import type { Scenario, ScenarioTemplate } from "./types";

/** Planning assumes nobody serves faster than this. */
const FASTEST_SERVE_MS = 5_000;

export type DayConfig = {
  /** How long the shop takes new customers. Those already at the counter can still be served after. */
  lengthMs: number;
  /** Customers at the counter at once. */
  maxAtCounter: number;
  /** Base patience; bigger orders get extra. */
  patienceMs: number;
  /** Extra patience for each item line beyond the first. */
  patiencePerSlotMs: number;
  /** Gap between arrivals at the start and at the end of the day (the rush builds up). */
  gapStartMs: number;
  gapEndMs: number;
};

/** Day 1 is gentle; every day after gets a bit busier, down to a floor. */
export function dayConfig(day: number): DayConfig {
  const d = Math.max(0, day - 1);
  return {
    lengthMs: 180_000,
    maxAtCounter: day <= 1 ? 2 : 3,
    patienceMs: Math.max(50_000, 95_000 - d * 7_000),
    patiencePerSlotMs: 10_000,
    gapStartMs: Math.max(12_000, 22_000 - d * 2_000),
    gapEndMs: Math.max(7_000, 14_000 - d * 1_500),
  };
}

export function patienceFor(order: Scenario, cfg: DayConfig): number {
  return cfg.patienceMs + Math.max(0, order.slots.length - 1) * cfg.patiencePerSlotMs;
}

export type DayPlan = {
  config: DayConfig;
  orders: Scenario[];
  /** gaps[i] = wait after customer i arrives before customer i+1 may come. */
  gaps: number[];
};

/** Everything random about a day is decided up front, so the game itself stays predictable and testable. */
export function planDay(templates: ScenarioTemplate[], day: number, rng: Rng, yesterday: string[] = []): DayPlan {
  const config = dayConfig(day);
  // Enough customers for a fast player who never lets the counter empty (one every
  // ~5 seconds). Every request once first; past that, requests come back with a
  // new wording, quantities and customer.
  const count = Math.ceil(config.lengthMs / FASTEST_SERVE_MS) + 2;
  const orders = buildDay(templates, rng, yesterday, Math.min(count, templates.length));
  while (orders.length < count) {
    const recent = orders.slice(-8).map((o) => o.id);
    orders.push(...buildDay(templates, rng, recent, Math.min(count - orders.length, templates.length - recent.length)));
  }
  // Gaps shrink as the day goes on, following roughly when each customer will come.
  let at = 0;
  const gaps = orders.map((_, i) => {
    const progress = Math.min(1, at / config.lengthMs);
    const base = config.gapStartMs + (config.gapEndMs - config.gapStartMs) * progress;
    const gap = i === 0 ? 5_000 : Math.round(base * (0.8 + rng() * 0.4)); // a second customer soon
    at += gap;
    return gap;
  });
  return { config, orders, gaps };
}

/** 95_000 -> "1:35" */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
