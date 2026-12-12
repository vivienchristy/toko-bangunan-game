/**
 * Inside Toko Bintang Utama Lestari, seen from the front: one long strip of
 * the back wall with the shop's departments side by side and the till in the
 * middle, facing the street door. Laid out after the real shop, simplified.
 *
 * Two layers of the same size: `back` (wall, racks, door) and `front` (just the
 * till counter), so customers can stand between them.
 */
import type { CategoryId } from "../game/types";
import { cached, createGrid, ellipse, rect, set, type Grid } from "./pixel";

export type ZoneId = CategoryId | "kasir";
export type Zone = { id: ZoneId; x: number; w: number };

/** Left to right, as you walk along the shop. The till is in the middle so no rack is far. */
export const ZONES: Zone[] = (() => {
  const order: [ZoneId, number][] = [
    ["semen", 48],
    ["pipa", 48],
    ["paku", 48],
    ["kasir", 86],
    ["cat", 48],
    ["listrik", 48],
  ];
  let x = 0;
  return order.map(([id, w]) => {
    const z = { id, x, w };
    x += w;
    return z;
  });
})();

export const FLOOR_W = ZONES.reduce((s, z) => s + z.w, 0);
export const FLOOR_H = 64;
/** Where the wall meets the floor, and where feet stand. */
export const WALL_BOTTOM = 47;
export const FEET_Y = 60;

export const zoneOf = (id: ZoneId) => ZONES.find((z) => z.id === id)!;
export const zoneCenter = (id: ZoneId) => {
  const z = zoneOf(id);
  return z.x + z.w / 2;
};

/** Where the shopkeeper stands in a zone: in front of a rack, or at the end of the till. */
export const standX = (id: ZoneId) =>
  id === "kasir" ? zoneOf("kasir").x + 7 : zoneCenter(id);

const pick = <T>(list: readonly T[], i: number) => list[i % list.length];

function room(g: Grid) {
  rect(g, 0, 0, FLOOR_W - 1, WALL_BOTTOM, "W");
  // Ceiling with bare bulbs.
  rect(g, 0, 0, FLOOR_W - 1, 2, "w");
  rect(g, 0, 3, FLOOR_W - 1, 3, "g");
  for (let x = 20; x < FLOOR_W; x += 54) {
    set(g, x, 4, "G");
    rect(g, x - 1, 5, x + 1, 6, "y");
  }
  rect(g, 0, WALL_BOTTOM, FLOOR_W - 1, WALL_BOTTOM, "v");
  // Concrete floor.
  rect(g, 0, WALL_BOTTOM + 1, FLOOR_W - 1, FLOOR_H - 1, "U");
  for (let x = 0; x < FLOOR_W; x += 23)
    rect(g, x, WALL_BOTTOM + 1, x + 6, WALL_BOTTOM + 1, "v");
  for (let x = 7; x < FLOOR_W; x += 31) set(g, x, 55 + (x % 6), "v");
}

/** Stack of sacks standing on the floor. */
function sacks(g: Grid, x: number, rows: number, body: string, band: string) {
  for (let r = 0; r < rows; r++) {
    const y = WALL_BOTTOM + 2 - (r + 1) * 4;
    const off = r % 2;
    rect(g, x + off, y, x + 11 + off, y + 3, body);
    rect(g, x + 1 + off, y + 2, x + 10 + off, y + 2, band);
    set(g, x + off, y + 3, "c");
    set(g, x + 11 + off, y, "c");
  }
}

function gudang(g: Grid, x0: number) {
  sacks(g, x0 + 2, 8, "x", "r");
  sacks(g, x0 + 15, 6, "w", "b");
  // Bricks.
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      rect(
        g,
        x0 + 30 + c * 4 + (r % 2),
        46 - r * 3,
        x0 + 32 + c * 4 + (r % 2),
        47 - r * 3,
        r % 2 ? "R" : "r",
      );
  // Rebar bundle leaning on the wall.
  for (let i = 0; i < 4; i++)
    for (let y = 10; y < 34; y++)
      set(g, x0 + 34 + i + Math.floor((y - 10) / 8), y, i % 2 ? "G" : "g");
  // Sand sacks.
  sacks(g, x0 + 28, 2, "z", "c");
}

function steelRack(g: Grid, x0: number, w: number, shelves: number[]) {
  rect(g, x0 + 2, 9, x0 + 3, WALL_BOTTOM, "B");
  rect(g, x0 + w - 4, 9, x0 + w - 3, WALL_BOTTOM, "B");
  for (const y of shelves) rect(g, x0 + 2, y, x0 + w - 3, y, "B");
}

function pipaRack(g: Grid, x0: number) {
  steelRack(g, x0, 48, [16, 26, 36, 46]);
  // Pipes lying on the shelves, ends facing us.
  for (const [r, y] of [17, 27, 37].entries()) {
    for (let i = 0; i < 9; i++) {
      const cx = x0 + 7 + i * 4 + (r % 2) * 2;
      if (cx > x0 + 42) continue;
      const big = (i + r) % 3 === 0;
      ellipse(
        g,
        cx + 0.5,
        y + 4.5,
        big ? 2 : 1.6,
        big ? 2 : 1.6,
        i % 4 === 0 ? "g" : "w",
      );
      set(g, cx, y + 4, "G");
    }
  }
  // Fittings in a tray on top.
  for (let i = 0; i < 8; i++)
    rect(
      g,
      x0 + 6 + i * 4,
      12 + (i % 2),
      x0 + 8 + i * 4,
      15,
      pick(["w", "q", "b", "r"], i),
    );
}

function pakuWall(g: Grid, x0: number) {
  // Pegboard with hanging packs.
  rect(g, x0 + 2, 8, x0 + 45, 27, "c");
  for (let y = 10; y < 27; y += 3)
    for (let x = x0 + 4; x < x0 + 45; x += 3) set(g, x, y, "C");
  for (let i = 0; i < 9; i++) {
    const x = x0 + 4 + i * 4.6;
    const color = pick(["r", "y", "b", "G", "o"], i);
    rect(
      g,
      Math.round(x),
      11 + (i % 2) * 7,
      Math.round(x) + 2,
      16 + (i % 2) * 7,
      color,
    );
    set(g, Math.round(x) + 1, 10 + (i % 2) * 7, "G");
  }
  // Rows of blue parts bins.
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      const x = x0 + 3 + c * 8 + (r % 2);
      const y = 29 + r * 4.5;
      rect(g, x, Math.round(y), x + 7, Math.round(y) + 3, "B");
      rect(g, x + 1, Math.round(y) + 1, x + 6, Math.round(y) + 2, "b");
      rect(g, x + 2, Math.round(y) + 1, x + 4, Math.round(y) + 1, "w");
    }
}

function kasirBack(g: Grid, x0: number, w: number) {
  // The street door at the back: bright daylight, a palm and the road.
  const dx0 = x0 + 26;
  const dx1 = x0 + w - 27;
  rect(g, dx0 - 2, 6, dx1 + 2, WALL_BOTTOM, "G");
  rect(g, dx0, 8, dx1, WALL_BOTTOM, "q");
  rect(g, dx0, 34, dx1, WALL_BOTTOM, "U");
  rect(g, dx0, 30, dx1, 33, "X");
  ellipse(g, dx0 + 8, 18, 7, 3, "m");
  ellipse(g, dx0 + 13, 15, 6, 2.5, "M");
  rect(g, dx0 + 9, 18, dx0 + 10, 33, "C");
  ellipse(g, dx1 - 6, 22, 5, 3, "m");
  // Saws hanging over the doorway.
  for (let i = 0; i < 7; i++)
    rect(
      g,
      dx0 + 2 + i * 4,
      8,
      dx0 + 3 + i * 4,
      13 + (i % 2),
      i % 3 ? "r" : "y",
    );
  // Shelves of boxed goods either side.
  for (const sx of [x0 + 3, dx1 + 4]) {
    for (const [r, y] of [14, 24, 34].entries()) {
      rect(g, sx, y + 6, sx + 19, y + 6, "C");
      for (let i = 0; i < 5; i++)
        rect(
          g,
          sx + 1 + i * 4,
          y + 6 - (3 + ((i + r) % 3)),
          sx + 3 + i * 4,
          y + 5,
          pick(["w", "b", "y", "r", "m", "q"], i + r * 2),
        );
    }
  }
}

function catRack(g: Grid, x0: number) {
  steelRack(g, x0, 48, [18, 30, 42]);
  rect(g, x0 + 4, 18, x0 + 43, 18, "z");
  rect(g, x0 + 4, 30, x0 + 43, 30, "z");
  // Paint pails with coloured labels.
  for (const [r, y] of [18, 30, 42].entries()) {
    for (let i = 0; i < 6; i++) {
      const x = x0 + 5 + i * 6 + (r % 2);
      if (x > x0 + 39) continue;
      rect(g, x, y - 7, x + 4, y - 1, "w");
      rect(
        g,
        x,
        y - 5,
        x + 4,
        y - 3,
        pick(["b", "y", "r", "t", "l", "o"], i + r),
      );
      rect(g, x, y - 7, x + 4, y - 7, "g");
    }
  }
  // Rollers on long poles leaning at the side.
  for (let i = 0; i < 3; i++) {
    rect(g, x0 + 44 + i, 12 + i * 2, x0 + 44 + i, WALL_BOTTOM, "y");
    rect(g, x0 + 43 + i, 10 + i * 2, x0 + 45 + i, 12 + i * 2, "w");
  }
}

function listrikCase(g: Grid, x0: number) {
  // Tall glass display cabinet with boxed lamps and switches.
  rect(g, x0 + 3, 8, x0 + 44, WALL_BOTTOM - 4, "g");
  rect(g, x0 + 4, 9, x0 + 43, WALL_BOTTOM - 5, "j");
  for (const [r, y] of [16, 24, 32, 40].entries()) {
    rect(g, x0 + 4, y, x0 + 43, y, "g");
    for (let i = 0; i < 7; i++)
      rect(
        g,
        x0 + 5 + Math.round(i * 5.5),
        y - 5,
        x0 + 8 + Math.round(i * 5.5),
        y - 1,
        pick(["w", "l", "w", "m", "y", "w"], i + r),
      );
  }
  rect(g, x0 + 23, 9, x0 + 23, WALL_BOTTOM - 5, "g");
  for (let i = 0; i < 5; i++) set(g, x0 + 6 + i, 12 + i, "w");
  // Cable reels on the floor in front.
  for (const [i, c] of (["r", "b", "y"] as const).entries()) {
    ellipse(g, x0 + 10 + i * 12, WALL_BOTTOM - 1, 4, 4, c);
    ellipse(g, x0 + 10 + i * 12, WALL_BOTTOM - 1, 1.5, 1.5, "K");
  }
}

export const floorSprite = cached((layer: "back" | "front") => {
  const g = createGrid(FLOOR_W, FLOOR_H);
  const k = zoneOf("kasir");
  if (layer === "front") {
    // The till: a glass-topped counter, cash box and a pile of nota.
    const x0 = k.x + 8;
    const x1 = k.x + k.w - 9;
    rect(g, x0, 40, x1, 40, "j");
    rect(g, x0, 41, x1, 41, "w");
    rect(g, x0, 42, x1, 56, "C");
    rect(g, x0, 42, x1, 43, "e");
    for (let x = x0 + 3; x < x1 - 2; x += 17) rect(g, x, 46, x + 13, 53, "c");
    rect(g, x0, 56, x1, 57, "e");
    rect(g, x0 + 4, 35, x0 + 12, 39, "G");
    rect(g, x0 + 5, 36, x0 + 11, 37, "J");
    for (let i = 0; i < 5; i++)
      rect(g, x1 - 12, 39 - i, x1 - 5, 39 - i, i % 2 ? "w" : "f");
    return g;
  }
  room(g);
  for (const z of ZONES) {
    if (z.id === "semen") gudang(g, z.x);
    if (z.id === "pipa") pipaRack(g, z.x);
    if (z.id === "paku") pakuWall(g, z.x);
    if (z.id === "kasir") kasirBack(g, z.x, z.w);
    if (z.id === "cat") catRack(g, z.x);
    if (z.id === "listrik") listrikCase(g, z.x);
  }
  return g;
});
