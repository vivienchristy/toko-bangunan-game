import { describe, expect, it } from "vitest";
import { buildOrder } from "./orders";
import { dayConfig, formatClock, planDay, type DayPlan } from "./rush";
import {
  activeCustomer,
  dayScore,
  initialState,
  isWaiting,
  patienceLeft,
  reducer,
  REACT_MS,
  TEMPLATES,
  type Action,
  type GameState,
} from "./state";

const T0 = 1_000_000;
const tpl = (id: string) => TEMPLATES.find((t) => t.id === id)!;
const fixed = () => 0;

/** A small, predictable day: 2 at the counter, 60s patience, a customer every 10s for 60s. */
function testPlan(): DayPlan {
  const ids = ["stop-kran", "kabel-kipas", "tambal-tembok", "rak-dinding", "ganti-lampu"];
  const faces = ["darto", "sri", "joko", "ani", "budi"] as const;
  return {
    config: {
      lengthMs: 60_000,
      maxAtCounter: 2,
      patienceMs: 30_000,
      patiencePerSlotMs: 0,
      gapStartMs: 10_000,
      gapEndMs: 10_000,
    },
    orders: ids.map((id, i) => buildOrder(tpl(id), faces[i], "Pak Tes", fixed)),
    gaps: ids.map(() => 10_000),
  };
}

/** Runs the shop for `ms` of wall time in 100ms ticks, like the screen does. */
function run(s: GameState, ms: number, wall: { now: number }): GameState {
  for (let t = 0; t < ms; t += 100) {
    wall.now += 100;
    s = reducer(s, { type: "TICK", now: wall.now });
  }
  return s;
}

function start(plan = testPlan()) {
  const wall = { now: T0 };
  const s = reducer(initialState, { type: "START", plan, day: 1, now: T0 });
  return { s, wall };
}

const act = (s: GameState, ...actions: Action[]) => actions.reduce(reducer, s);

describe("arrivals", () => {
  it("opens with one customer, selected and ready", () => {
    const { s } = start();
    expect(s.phase).toBe("open");
    expect(s.counter).toHaveLength(1);
    expect(activeCustomer(s)?.order.id).toBe("stop-kran");
  });

  it("brings the next customer after the gap, but never more than the counter holds", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 10_000, wall);
    expect(s.counter).toHaveLength(2);
    s = run(s, 15_000, wall);
    expect(s.counter).toHaveLength(2); // full: the third waits for room
  });

  it("never leaves the counter idle: serving the last waiting customer brings the next one at once", () => {
    const day = start();
    let s = day.s;
    s = act(s, { type: "ADD", itemId: "stopkran-1/2" }, { type: "SUBMIT" });
    s = run(s, 100, day.wall);
    expect(s.counter.filter(isWaiting)).toHaveLength(1);
    expect(activeCustomer(s)?.order.id).toBe("kabel-kipas");
  });

  it("gives customers at the counter different faces", () => {
    const plan = testPlan();
    plan.orders = plan.orders.map((o) => ({ ...o, avatar: "darto" as const }));
    const day = start(plan);
    const wall = day.wall;
    let s = day.s;
    s = run(s, 10_000, wall);
    const faces = s.counter.map((c) => c.order.avatar);
    expect(new Set(faces).size).toBe(faces.length);
  });
});

describe("patience", () => {
  it("drains while waiting, and the customer walks out at zero with no points", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 15_000, wall);
    expect(patienceLeft(s.counter[0], s.clock)).toBeCloseTo(0.5, 1);
    s = run(s, 15_100, wall);
    expect(s.log[0]).toMatchObject({ result: null });
    expect(isWaiting(s.counter.find((c) => c.order.id === "stop-kran")!)).toBe(false);
  });

  it("stops while paused", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 5_000, wall);
    s = reducer(s, { type: "PAUSE" });
    s = run(s, 60_000, wall); // a long break
    expect(s.clock).toBe(5_000);
    s = reducer(s, { type: "RESUME", now: wall.now });
    s = run(s, 1_000, wall);
    expect(s.clock).toBe(6_000);
    expect(s.log).toHaveLength(0);
  });

  it("doesn't jump ahead after a long gap between ticks (phone asleep)", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    wall.now += 120_000;
    s = reducer(s, { type: "TICK", now: wall.now });
    expect(s.clock).toBeLessThanOrEqual(500);
  });
});

describe("serving", () => {
  it("keeps a separate basket for each customer", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 10_000, wall);
    const [a, b] = s.counter;
    s = act(s, { type: "ADD", itemId: "stopkran-1/2" }, { type: "SELECT", uid: b.uid }, { type: "ADD", itemId: "isolasi" });
    expect(s.counter.find((c) => c.uid === a.uid)!.basket).toEqual({ "stopkran-1/2": 1 });
    expect(s.counter.find((c) => c.uid === b.uid)!.basket).toEqual({ isolasi: 1 });
  });

  it("scores the order, logs it, and moves on to the next waiting customer", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 10_000, wall);
    s = act(s, { type: "ADD", itemId: "stopkran-1/2" }, { type: "ADD", itemId: "lem" }, { type: "SUBMIT" });
    expect(s.log).toHaveLength(1);
    expect(s.log[0].result?.reaction).toBe("happy");
    expect(dayScore(s)).toBeGreaterThan(0);
    expect(activeCustomer(s)?.order.id).toBe("kabel-kipas");
  });

  it("lets a served customer react, then frees their spot", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = act(s, { type: "ADD", itemId: "stopkran-1/2" }, { type: "SUBMIT" });
    expect(s.counter).toHaveLength(1);
    s = run(s, REACT_MS + 100, wall);
    expect(s.counter.some((c) => c.order.id === "stop-kran")).toBe(false);
  });

  it("ignores an empty handover", () => {
    const { s } = start();
    expect(reducer(s, { type: "SUBMIT" })).toBe(s);
  });
});

describe("closing time", () => {
  it("takes no new customers after time is up, lets the last ones be served, then closes", () => {
    const day = start();
    const wall = day.wall;
    let s = day.s;
    s = run(s, 59_000, wall);
    const before = s.nextIndex;
    s = run(s, 2_000, wall);
    expect(s.nextIndex).toBe(before);
    expect(s.phase).toBe("open"); // someone is still at the counter
    while (activeCustomer(s)) {
      const c = activeCustomer(s)!;
      for (const slot of c.order.slots) for (let i = 0; i < slot.qty; i++) s = reducer(s, { type: "ADD", itemId: slot.accept[0] });
      s = reducer(s, { type: "SUBMIT" });
    }
    s = run(s, REACT_MS + 200, wall);
    expect(s.phase).toBe("summary");
  });
});

describe("day plans", () => {
  it("gets busier on later days, down to a floor", () => {
    expect(dayConfig(1).maxAtCounter).toBe(2);
    expect(dayConfig(2).maxAtCounter).toBe(3);
    expect(dayConfig(5).patienceMs).toBeLessThan(dayConfig(1).patienceMs);
    expect(dayConfig(99).patienceMs).toBe(50_000);
  });

  it("plans enough different customers to keep coming all day", () => {
    const plan = planDay(TEMPLATES, 3, Math.random);
    expect(plan.orders.length).toBeGreaterThanOrEqual(plan.config.lengthMs / plan.config.gapStartMs);
    const firstRound = plan.orders.slice(0, TEMPLATES.length);
    expect(new Set(firstRound.map((o) => o.id)).size).toBe(firstRound.length);
    for (let i = 1; i < plan.orders.length; i++) expect(plan.orders[i].id).not.toBe(plan.orders[i - 1].id);
    expect(plan.gaps).toHaveLength(plan.orders.length);
  });

  it("formats the clock", () => {
    expect(formatClock(95_000)).toBe("1:35");
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(4_100)).toBe("0:05");
  });
});
