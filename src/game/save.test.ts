import { describe, expect, it } from "vitest";
import { buildDay } from "./orders";
import { emptyStats, fromSavedDay, parseStats, recordDay, toSavedDay } from "./save";
import { initialState, reducer, TEMPLATES, type GameState } from "./state";
import type { ScoreResult } from "./types";

const ids = buildDay(TEMPLATES, () => 0.42);
const T0 = 1_000_000;

function startDay(): GameState {
  return reducer(initialState, { type: "START", queue: ids, now: T0 });
}

const result = (total: number, reaction: ScoreResult["reaction"] = "happy"): ScoreResult => ({
  lines: [],
  hintPenalty: 0,
  timeBonus: 0,
  total,
  max: 30,
  reaction,
});

describe("pause and resume", () => {
  it("ignores gameplay while paused", () => {
    let s = reducer(startDay(), { type: "PAUSE", now: T0 + 1000 });
    s = reducer(s, { type: "ADD", itemId: "lem" });
    expect(s.basket).toEqual({});
  });

  it("doesn't count paused time against the order timer", () => {
    let s = startDay();
    s = reducer(s, { type: "PAUSE", now: T0 + 5_000 });
    s = reducer(s, { type: "RESUME", now: T0 + 65_000 });
    expect(s.paused).toBe(false);
    // 60s of pause pushed the start forward: only 5s have counted so far
    expect(T0 + 65_000 - s.startedAt).toBe(5_000);
  });

  it("quits to the title from a day", () => {
    const s = reducer(startDay(), { type: "QUIT" });
    expect(s.phase).toBe("title");
  });

  it("goes back to the title from the end-of-day summary", () => {
    const summary: GameState = { ...startDay(), phase: "summary" };
    expect(reducer(summary, { type: "QUIT" }).phase).toBe("title");
  });
});

describe("saving the day", () => {
  it("round-trips a day and keeps the timer where it stopped", () => {
    let s = startDay();
    s = reducer(s, { type: "ADD", itemId: "lem" });
    const saved = toSavedDay(s, T0 + 12_000)!;
    const json = JSON.parse(JSON.stringify(saved));

    const loaded = fromSavedDay(json, T0 + 500_000)!;
    expect(loaded.phase).toBe("serving");
    expect(loaded.basket).toEqual({ lem: 1 });
    expect(loaded.queue).toEqual(ids);
    expect(T0 + 500_000 - loaded.startedAt).toBe(12_000);
  });

  it("saves a paused day with the clock stopped at the pause", () => {
    let s = startDay();
    s = reducer(s, { type: "PAUSE", now: T0 + 7_000 });
    expect(toSavedDay(s, T0 + 90_000)!.elapsedMs).toBe(7_000);
  });

  it("doesn't save outside a day", () => {
    expect(toSavedDay(initialState, T0)).toBeNull();
  });

  it("rejects damaged or outdated saves", () => {
    const good = toSavedDay(startDay(), T0)!;
    expect(fromSavedDay(null, T0)).toBeNull();
    expect(fromSavedDay("nonsense", T0)).toBeNull();
    expect(fromSavedDay({ ...good, v: 3 }, T0)).toBeNull(); // unknown newer format
    expect(fromSavedDay({ ...good, v: 1 }, T0)).toBeNull(); // old format
    expect(fromSavedDay({ ...good, queue: [{ ...ids[0], id: "deleted-request" }] }, T0)).toBeNull();
    const badSlot = { ...ids[0], slots: [{ accept: ["deleted-item"], qty: 1 }] };
    expect(fromSavedDay({ ...good, queue: [badSlot] }, T0)).toBeNull();
    expect(fromSavedDay({ ...good, basket: { "deleted-item": 1 } }, T0)).toBeNull();
    expect(fromSavedDay({ ...good, index: 99 }, T0)).toBeNull();
    expect(fromSavedDay({ ...good, results: [result(10)] }, T0)).toBeNull(); // results don't match index
  });
});

describe("stats", () => {
  const day = [result(30, "happy"), result(10, "annoyed")];

  it("records a finished day", () => {
    const r = recordDay(emptyStats, 42, day);
    expect(r.stats).toMatchObject({ bestScore: 40, daysPlayed: 1, customersServed: 2, happyCustomers: 1 });
    expect(r.newBest).toBe(true);
  });

  it("remembers the day's requests for tomorrow", () => {
    const r = recordDay(emptyStats, 42, day, ["cat-kamar", "rak-dinding"]);
    expect(r.stats.lastRequests).toEqual(["cat-kamar", "rak-dinding"]);
  });

  it("never counts the same day twice", () => {
    const once = recordDay(emptyStats, 42, day).stats;
    const twice = recordDay(once, 42, day);
    expect(twice.changed).toBe(false);
    expect(twice.stats.daysPlayed).toBe(1);
  });

  it("keeps the best score when a day is worse", () => {
    const first = recordDay(emptyStats, 1, day).stats;
    const r = recordDay(first, 2, [result(5, "okay")]);
    expect(r.stats.bestScore).toBe(40);
    expect(r.newBest).toBe(false);
  });

  it("falls back to empty stats for bad data", () => {
    expect(parseStats(null)).toEqual(emptyStats);
    expect(parseStats({ bestScore: -5, daysPlayed: "x" })).toEqual(emptyStats);
  });
});
