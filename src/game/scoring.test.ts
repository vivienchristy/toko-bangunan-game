import { describe, expect, it } from "vitest";
import { scoreOrder, timeBonus } from "./scoring";
import type { Scenario } from "./types";

const kran: Scenario = {
  id: "ganti-kran",
  customer: "Bu Sri",
  avatar: "sri",
  request: "",
  plainRequest: "",
  slots: [
    { accept: ["kran-1/2"], qty: 1 },
    { accept: ["sdd-1/2"], qty: 1 },
  ],
  forgotten: ["seal", "lem"],
  lines: { happy: "", okay: "", annoyed: "" },
  verified: false,
};

const fast = { seconds: 10, usedHint: false };

describe("scoreOrder", () => {
  it("gives full marks and a happy reaction for a perfect, fast basket", () => {
    const r = scoreOrder(kran, { "kran-1/2": 1, "sdd-1/2": 1 }, fast);
    expect(r.total).toBe(30);
    expect(r.max).toBe(30);
    expect(r.reaction).toBe("happy");
  });

  it("adds a bonus for each forgotten add-on", () => {
    const r = scoreOrder(kran, { "kran-1/2": 1, "sdd-1/2": 1, seal: 1 }, fast);
    expect(r.total).toBe(35);
    expect(r.lines.some((l) => l.kind === "forgotten-bonus")).toBe(true);
  });

  it("marks a missing item, drops the time bonus, and is never happy", () => {
    const r = scoreOrder(kran, { "kran-1/2": 1 }, fast);
    expect(r.lines.find((l) => l.kind === "missing")).toBeTruthy();
    expect(r.timeBonus).toBe(0);
    expect(r.reaction).not.toBe("happy");
  });

  it("gives partial points for the right item in the wrong quantity", () => {
    const r = scoreOrder(kran, { "kran-1/2": 3, "sdd-1/2": 1 }, fast);
    expect(r.lines[0]).toMatchObject({ kind: "wrong-qty", points: 5 });
  });

  it("accepts any quantity within qtyMax", () => {
    const s: Scenario = { ...kran, slots: [{ accept: ["sok-1/2"], qty: 1, qtyMax: 2 }] };
    const r = scoreOrder(s, { "sok-1/2": 2 }, fast);
    expect(r.lines[0].kind).toBe("correct");
  });

  it("accepts an alternative item for a slot", () => {
    const s: Scenario = { ...kran, slots: [{ accept: ["sdd-1/2", "sdl-1/2"], qty: 1 }] };
    const r = scoreOrder(s, { "sdl-1/2": 1 }, fast);
    expect(r.lines[0].kind).toBe("correct");
  });

  it("penalizes unrelated extra items and the hint", () => {
    const r = scoreOrder(
      kran,
      { "kran-1/2": 1, "sdd-1/2": 1, "dop-1/2": 1 },
      { seconds: 10, usedHint: true },
    );
    expect(r.total).toBe(30 - 3 - 5);
  });

  it("gives no forgotten-item bonus when the order itself is missing", () => {
    const r = scoreOrder(kran, { lem: 1 }, fast);
    expect(r.lines.some((l) => l.kind === "forgotten-bonus")).toBe(false);
    expect(r.total).toBe(0);
  });

  it("never goes below zero", () => {
    const r = scoreOrder(kran, { "dop-1/2": 1, "tee-1/2": 1 }, { seconds: 90, usedHint: true });
    expect(r.total).toBe(0);
    expect(r.reaction).toBe("annoyed");
  });
});

describe("timeBonus", () => {
  it("is full until 20s, zero from 60s, linear between", () => {
    expect(timeBonus(5)).toBe(10);
    expect(timeBonus(40)).toBe(5);
    expect(timeBonus(75)).toBe(0);
  });
});
