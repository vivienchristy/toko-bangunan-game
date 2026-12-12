import { describe, expect, it } from "vitest";
import {
  blocked,
  mapLayout,
  mapPath,
  mapSizeFor,
  zoneAt,
  type Pt,
} from "./shopMap";

const SIZES = [
  [176, 150],
  [176, 190],
  [230, 150],
] as const;

describe("map layout", () => {
  it("fills the area: one side at the minimum, the other grows", () => {
    expect(mapSizeFor(1000, 852)).toEqual({ w: 176, h: 150 });
    expect(mapSizeFor(700, 760).w).toBe(176);
    expect(mapSizeFor(700, 760).h).toBeGreaterThan(150);
    expect(mapSizeFor(1000, 600).h).toBe(150);
  });

  for (const [w, h] of SIZES) {
    const l = mapLayout(w, h);
    const spots = Object.values(l.stand);

    it(`${w}×${h}: every stand spot is open floor and belongs to its zone`, () => {
      for (const [id, s] of Object.entries(l.stand)) {
        expect(blocked(l, s)).toBe(false);
        expect(zoneAt(l, s)).toBe(id);
      }
      expect(blocked(l, l.door)).toBe(false);
      expect(blocked(l, l.pay)).toBe(false);
    });

    it(`${w}×${h}: paths go in straight lines and never through furniture`, () => {
      for (const a of [...spots, l.door, l.pay])
        for (const b of [...spots, l.door, l.pay]) {
          const path = mapPath(l, a, b);
          if (a.x === b.x && a.y === b.y) {
            expect(path).toEqual([]);
            continue;
          }
          expect(path[path.length - 1]).toEqual(b);
          expect(path.length).toBeLessThanOrEqual(6);
          let prev: Pt = a;
          for (const p of path) {
            for (let t = 0; t <= 1; t += 0.05)
              expect(
                blocked(l, {
                  x: prev.x + (p.x - prev.x) * t,
                  y: prev.y + (p.y - prev.y) * t,
                }),
              ).toBe(false);
            prev = p;
          }
        }
    });
  }
});
