import { describe, expect, it } from "vitest";
import { complaintFor, problemsIn } from "./complaint";
import { planDay } from "./rush";
import { scoreOrder } from "./scoring";
import { activeCustomer, initialState, reducer, TEMPLATES, WRONG_PATIENCE_MS, type GameState } from "./state";

const T0 = 1_000_000;
const plan = planDay(TEMPLATES, 1, () => 0.42);

/** A day with its first customer at the counter. */
function withCustomer(): GameState {
  let s = reducer(initialState, { type: "START", plan, day: 1, now: T0 });
  for (let t = 1; !activeCustomer(s) && t < 400; t++) s = reducer(s, { type: "TICK", now: T0 + t * 100 });
  return s;
}

/** Something from a rack the customer certainly doesn't want. */
function wrongItem(s: GameState) {
  const wanted = new Set(activeCustomer(s)!.order.slots.flatMap((sl) => sl.accept));
  return ["semen", "kabel", "lem", "cat-tembok"].find((id) => !wanted.has(id))!;
}

describe("a wrong bag", () => {
  it("comes back with a complaint, and the customer keeps waiting with less patience", () => {
    let s = withCustomer();
    const c = activeCustomer(s)!;
    s = reducer(s, { type: "ADD", itemId: wrongItem(s) });
    s = reducer(s, { type: "SUBMIT" });
    const after = activeCustomer(s)!;
    expect(after.uid).toBe(c.uid);
    expect(after.result).toBeUndefined();
    expect(after.wrongTries).toBe(1);
    expect(after.complaint?.text).toMatch(/\w/);
    expect(after.patienceMs).toBe(c.patienceMs - WRONG_PATIENCE_MS);
    expect(Object.keys(after.basket).length).toBe(1);
    expect(s.log).toHaveLength(0);
  });

  it("says something different each time, and names the item from the second try", () => {
    let s = withCustomer();
    s = reducer(s, { type: "ADD", itemId: wrongItem(s) });
    s = reducer(s, { type: "SUBMIT" });
    const first = activeCustomer(s)!.complaint!.text;
    s = reducer(s, { type: "SUBMIT" });
    const second = activeCustomer(s)!.complaint!.text;
    expect(second).not.toBe(first);
    expect(first).toMatch(/rak/);
  });

  it("once put right, is accepted with a small penalty and no delight", () => {
    let s = withCustomer();
    const c = activeCustomer(s)!;
    s = reducer(s, { type: "ADD", itemId: wrongItem(s) });
    s = reducer(s, { type: "SUBMIT" });
    s = reducer(s, { type: "REMOVE", itemId: wrongItem(s) });
    for (const slot of c.order.slots)
      for (let i = 0; i < slot.qty; i++) s = reducer(s, { type: "ADD", itemId: slot.accept[0] });
    s = reducer(s, { type: "SUBMIT" });
    const done = s.counter.find((x) => x.uid === c.uid)!;
    expect(done.result?.retryPenalty).toBe(5);
    expect(done.result?.reaction).not.toBe("happy");
    expect(s.log).toHaveLength(1);
  });
});

describe("complaint lines", () => {
  it("are empty for a right bag", () => {
    const order = plan.orders[0];
    const basket = Object.fromEntries(order.slots.map((sl) => [sl.accept[0], sl.qty]));
    const r = scoreOrder(order, basket, { seconds: 5, usedHint: false });
    expect(problemsIn(r)).toHaveLength(0);
    expect(complaintFor(r, 1)).toBe("");
  });
});
