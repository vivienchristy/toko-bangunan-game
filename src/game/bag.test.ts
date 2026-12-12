import { describe, expect, it } from "vitest";
import { bagLevel, packBasket } from "./bag";
import { ITEMS } from "./state";

describe("kresek", () => {
  it("only names real items as bulky", () => {
    const ids = new Set(ITEMS.map((i) => i.id));
    for (const id of [
      "pipa-1/2",
      "pipa-3/4",
      "semen",
      "pasir",
      "bata",
      "keramik",
      "besi",
    ])
      expect(ids.has(id)).toBe(true);
  });

  it("fills up with small goods and ignores bulky ones", () => {
    expect(bagLevel({})).toBe(0);
    expect(bagLevel({ semen: 3, "pipa-1/2": 2 })).toBe(0);
    expect(bagLevel({ lem: 1, semen: 5 })).toBe(1);
    expect(bagLevel({ "knee-1/2": 2, lem: 2 })).toBe(2);
    expect(bagLevel({ paku: 6 })).toBe(3);
  });

  it("packs small goods in the bag and bulky ones beside it", () => {
    expect(packBasket({ semen: 2, kuas: 1, besi: 4, lem: 0 })).toEqual({
      inBag: [["kuas", 1]],
      beside: [
        ["semen", 2],
        ["besi", 4],
      ],
    });
  });
});
