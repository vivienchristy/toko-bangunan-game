import { describe, expect, it } from "vitest";
import { buildDay, buildOrder, CUSTOMERS_PER_DAY, fill, NAMES } from "./orders";
import { scoreOrder } from "./scoring";
import { ITEMS, TEMPLATES } from "./state";
import type { ScenarioTemplate } from "./types";

/** A repeatable "random" sequence, so each test gets the same dice rolls every run. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const itemIds = new Set(ITEMS.map((i) => i.id));

describe("scenario data", () => {
  it("only uses items that exist, and only vars the template defines", () => {
    for (const t of TEMPLATES) {
      for (const s of t.slots) {
        for (const id of s.accept) expect(itemIds, `${t.id} asks for ${id}`).toContain(id);
        if (typeof s.qty === "string") expect(t.vars, `${t.id} var ${s.qty}`).toHaveProperty(s.qty);
      }
      for (const id of t.forgotten) expect(itemIds, `${t.id} forgets ${id}`).toContain(id);
    }
  });

  it("leaves no unfilled blanks in any wording", () => {
    for (const t of TEMPLATES) {
      const o = buildOrder(t, "darto", "Pak Darto", seeded(1));
      for (const text of [...t.requests.map((r) => fill(r, { n: 2, m: 3 })), o.plainRequest]) {
        expect(text, t.id).not.toMatch(/\{/);
      }
    }
  });

  it("has unique ids and something in every category", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    expect(new Set(TEMPLATES.map((t) => t.category))).toEqual(new Set(["pipa", "semen", "cat", "paku", "listrik"]));
  });
});

describe("fill", () => {
  it("writes numbers as digits or words", () => {
    expect(fill("{n} batang, {n.w} lonjor", { n: 3 })).toBe("3 batang, tiga lonjor");
  });
});

describe("buildOrder", () => {
  const template: ScenarioTemplate = {
    id: "t",
    category: "pipa",
    vars: { n: [4] },
    requests: ["Knee {n.w} ya"],
    plain: "Butuh {n} knee",
    slots: [
      { accept: ["knee-3/4"], qty: "n" },
      { accept: ["sok-1/2"], qty: 1, extra: 1 },
    ],
    forgotten: ["lem"],
  };

  it("fills quantities into the wording and the slots, so scoring matches what was asked", () => {
    const o = buildOrder(template, "joko", "Mas Joko", seeded(3));
    expect(o.request).toBe("Knee empat ya");
    expect(o.slots[0]).toEqual({ accept: ["knee-3/4"], qty: 4 });
    expect(o.slots[1]).toEqual({ accept: ["sok-1/2"], qty: 1, qtyMax: 2 });
    const r = scoreOrder(o, { "knee-3/4": 4, "sok-1/2": 1 }, { seconds: 5, usedHint: false });
    expect(r.reaction).toBe("happy");
  });
});

describe("buildDay", () => {
  it("makes a full day of different requests, with faces spread out", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const day = buildDay(TEMPLATES, seeded(seed));
      expect(day).toHaveLength(CUSTOMERS_PER_DAY);
      expect(new Set(day.map((o) => o.id)).size).toBe(CUSTOMERS_PER_DAY);
      for (let i = 1; i < day.length; i++) expect(day[i].avatar, `seed ${seed}`).not.toBe(day[i - 1].avatar);
    }
  });

  it("can make a long day with a bigger cap per category", () => {
    const day = buildDay(TEMPLATES, seeded(4), [], 16);
    expect(day).toHaveLength(16);
    expect(new Set(day.map((o) => o.id)).size).toBe(16);
  });

  it("mixes departments: at most two requests from one category", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const day = buildDay(TEMPLATES, seeded(seed));
      const counts: Record<string, number> = {};
      for (const o of day) {
        const cat = TEMPLATES.find((t) => t.id === o.id)!.category;
        counts[cat] = (counts[cat] ?? 0) + 1;
      }
      expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(2);
    }
  });

  it("only gives a request to a customer who fits it, with one of that face's names", () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const o of buildDay(TEMPLATES, seeded(seed))) {
        const t = TEMPLATES.find((x) => x.id === o.id)!;
        if (t.who) expect(t.who).toContain(o.avatar);
        expect(NAMES[o.avatar]).toContain(o.customer);
      }
    }
  });

  it("avoids yesterday's requests", () => {
    const yesterday = buildDay(TEMPLATES, seeded(7)).map((o) => o.id);
    for (let seed = 1; seed <= 30; seed++) {
      const today = buildDay(TEMPLATES, seeded(seed), yesterday).map((o) => o.id);
      expect(today.filter((id) => yesterday.includes(id))).toEqual([]);
    }
  });

  it("makes different days from different rolls", () => {
    const a = buildDay(TEMPLATES, seeded(1)).map((o) => o.request);
    const b = buildDay(TEMPLATES, seeded(2)).map((o) => o.request);
    expect(a).not.toEqual(b);
  });
});
