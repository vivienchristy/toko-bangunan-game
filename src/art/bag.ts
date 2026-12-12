/**
 * The red kresek (plastic shopping bag) on the till. Four fill levels, open or tied.
 * Shaded by column (lit from the left), with a few wrinkles and a shine.
 */
import {
  cached,
  createGrid,
  outline,
  rampIndex,
  rect,
  set,
  type Grid,
} from "./pixel";

export type BagLevel = 0 | 1 | 2 | 3;
/** open/tied: the whole bag. back/front: an open bag split in two so items can sit in its mouth. */
export type BagKey = `${BagLevel}:${"open" | "tied" | "back" | "front"}`;

/** Top row of the bag body for each level (an empty bag sags). */
export const BAG_TOP = [16, 13, 12, 11] as const;

const W = 28;
const H = 30;
const CX = 14;
const RED = ["f", "r", "R"] as const;
const shade = (x: number, x0: number, x1: number) =>
  RED[rampIndex(x - x0, x1 - x0 + 1)];

/** One handle: a rounded ear with a slit, standing on the bag's rim. */
function ear(g: Grid, x0: number, yTop: number, yRim: number) {
  for (let y = yTop; y < yRim; y++) {
    const inset = y === yTop ? 1 : 0;
    for (let x = x0 + inset; x <= x0 + 4 - inset; x++)
      set(g, x, y, shade(x, x0, x0 + 4));
  }
  rect(g, x0 + 2, yTop + 2, x0 + 2, yRim - 2, "k");
}

export const bagSprite = cached((key: BagKey) => {
  const level = Number(key[0]) as BagLevel;
  const part = key.slice(2);
  const tied = part === "tied";
  const g0 = createGrid(W, H);
  if (part === "back") {
    // Just the handles, drawn behind whatever pokes out of the bag.
    const wt = 5 + level;
    ear(g0, CX - wt - 1, BAG_TOP[level] - 8, BAG_TOP[level] + 1);
    ear(g0, CX + wt - 4, BAG_TOP[level] - 8, BAG_TOP[level] + 1);
    outline(g0);
    return g0;
  }
  const g = createGrid(W, H);
  const top = BAG_TOP[level];
  const bot = H - 2;
  const wt = 5 + level; // half-width at the rim
  const wb = 7 + Math.round(level * 1.7); // half-width at the widest point

  for (let y = top; y <= bot; y++) {
    const t = (y - top) / (bot - top);
    let hw = Math.round(wt + (wb - wt) * Math.min(1, t * 1.5));
    if (tied && y - top < 3) hw = [2, 3, 4 + level][y - top]; // gathered neck under the knot
    if (y > bot - 2) hw -= y - (bot - 2); // rounded bottom corners
    const x0 = CX - hw;
    const x1 = CX + hw - 1;
    for (let x = x0; x <= x1; x++) set(g, x, y, shade(x, x0, x1));
  }

  // Wrinkles: an empty bag is crumpled, a full one is stretched smooth.
  const creases = level === 0 ? [-3, 0, 3] : level === 1 ? [-2, 3] : [2];
  for (const [i, dx] of creases.entries()) {
    for (let y = top + 3 + i; y < bot - 3; y += 5) {
      set(g, CX + dx, y, "R");
      set(g, CX + dx, y + 1, "R");
      set(g, CX + dx + 1, y + 2, "R");
    }
  }
  // Shine on the lit side.
  const shineX = CX - wb + 2;
  for (let y = top + 5; y < top + 5 + 2 + level; y++)
    set(g, shineX + (y > top + 6 ? 1 : 0), y, "w");

  if (tied) {
    // Knot with two little ears sticking up.
    rect(g, CX - 2, top - 2, CX + 1, top - 1, "r");
    rect(g, CX - 1, top - 2, CX, top - 2, "R");
    for (let i = 0; i < 4; i++) {
      set(g, CX - 3 - i, top - 3 - i, "f");
      set(g, CX - 2 - i, top - 3 - i, "r");
      set(g, CX + 1 + i, top - 3 - i, "r");
      set(g, CX + 2 + i, top - 3 - i, "R");
    }
  } else {
    // Open mouth: the dark inside shows along the rim.
    rect(g, CX - wt + 1, top, CX + wt - 2, top, "R");
    rect(g, CX - wt + 2, top + 1, CX + wt - 3, top + 1, "R");
    if (part === "open") {
      ear(g, CX - wt - 1, top - 8, top);
      ear(g, CX + wt - 4, top - 8, top);
    }
  }

  outline(g);
  return g;
});
