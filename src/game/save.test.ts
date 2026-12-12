import { describe, expect, it } from "vitest";
import { planDay } from "./rush";
import { emptyStats, fromSavedDay, parseStats, recordDay, toSavedDay } from "./save";
import { initialState, reducer, TEMPLATES, type GameState } from "./state";
import type { ScoreResult } from "./types";

const T0 = 1_000_000;
const plan = planDay(TEMPLATES, 1, () => 0.42);

function startDay(): GameState {
  return reducer(initialState, { type: "START", plan, day: 1, now: T0 });
}

const result = (total: number, reaction: ScoreResult["reaction"] = "happy"): ScoreResult => ({
  lines: [],
  hintPenalty: 0,
  timeBonus: 0,
  total,
  max: 30,
  reaction,
});

/** Saved data goes through JSON, like localStorage. */
const roundTrip = (s: GameState) => JSON.parse(JSON.stringify(toSavedDay(s)));

describe("saving the day", () => {
  it("round-trips an open shop: clock, counter and baskets", () => {
    let s = startDay();
    for (let t = 1; t <= 50; t++) s = reducer(s, { type: "TICK", now: T0 + t * 100 });
    s = reducer(s, { type: "ADD", itemId: "lem" });

    const loaded = fromSavedDay(roundTrip(s), T0 + 999_999)!;
    expect(loaded.clock).toBe(s.clock);
    expect(loaded.counter[0].basket).toEqual({ lem: 1 });
    expect(loaded.upcoming).toEqual(s.upcoming);
  });

  it("loads paused, without counting the time the game was closed", () => {
    const loaded = fromSavedDay(roundTrip(startDay()), T0 + 500_000)!;
    expect(loaded.paused).toBe(true);
    const resumed = reducer(reducer(loaded, { type: "RESUME", now: T0 + 500_000 }), { type: "TICK", now: T0 + 500_100 });
    expect(resumed.clock).toBe(100);
  });

  it("doesn't save outside an open shop", () => {
    expect(toSavedDay(initialState)).toBeNull();
  });

  it("rejects damaged or outdated saves", () => {
    const good = roundTrip(startDay());
    expect(fromSavedDay(good, T0)).not.toBeNull();
    expect(fromSavedDay(null, T0)).toBeNull();
    expect(fromSavedDay("nonsense", T0)).toBeNull();
    expect(fromSavedDay({ ...good, v: 2 }, T0)).toBeNull(); // older format
    expect(fromSavedDay({ ...good, state: { ...good.state, clock: -5 } }, T0)).toBeNull();
    const deletedRequest = { ...good.state, upcoming: [{ ...good.state.upcoming[0], id: "deleted-request" }] };
    expect(fromSavedDay({ ...good, state: deletedRequest }, T0)).toBeNull();
    const badBasket = { ...good.state, counter: [{ ...good.state.counter[0], basket: { "deleted-item": 1 } }] };
    expect(fromSavedDay({ ...good, state: badBasket }, T0)).toBeNull();
  });
});

describe("quitting", () => {
  it("goes back to the title from an open shop or the summary", () => {
    expect(reducer(startDay(), { type: "QUIT" }).phase).toBe("title");
    expect(reducer({ ...startDay(), phase: "summary" }, { type: "QUIT" }).phase).toBe("title");
  });
});

describe("stats", () => {
  const day = [result(30, "happy"), result(10, "annoyed"), null];

  it("records a finished day, counting walk-outs as customers but not as points", () => {
    const r = recordDay(emptyStats, 42, day);
    expect(r.stats).toMatchObject({ bestScore: 40, daysPlayed: 1, customersServed: 3, happyCustomers: 1 });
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
