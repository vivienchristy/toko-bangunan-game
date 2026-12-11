/**
 * A tiny pixel-art engine. Sprites are drawn in code onto a grid of palette
 * keys (see palette.ts), then an outline pass adds the 1px ink border, and
 * the grid is turned into a crisp SVG data URL.
 *
 * Draw fills only; never draw outlines by hand. `outline()` adds them.
 */
import { PALETTE } from "./palette";

export type Grid = { w: number; h: number; px: (string | null)[] };
/** Light, mid, dark. */
export type Ramp = readonly [string, string, string];
export type Sprite = { src: string; w: number; h: number };

export const createGrid = (w: number, h: number): Grid => ({
  w,
  h,
  px: Array<string | null>(w * h).fill(null),
});

const inBounds = (g: Grid, x: number, y: number) => x >= 0 && y >= 0 && x < g.w && y < g.h;

export const get = (g: Grid, x: number, y: number) => (inBounds(g, x, y) ? g.px[y * g.w + x] : null);

export function set(g: Grid, x: number, y: number, c: string | null) {
  if (inBounds(g, x, y)) g.px[y * g.w + x] = c;
}

/** Filled rectangle, corners inclusive. */
export function rect(g: Grid, x0: number, y0: number, x1: number, y1: number, c: string | null) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(g, x, y, c);
}

/** Which shade of a ramp the i-th of n rows/columns gets: light top quarter, dark bottom third. */
export function rampIndex(i: number, n: number): 0 | 1 | 2 {
  if (i < Math.round(n * 0.25)) return 0;
  if (i >= n - Math.round(n * 0.3)) return 2;
  return 1;
}

/** Horizontal cylinder: shaded by row (lit from above). */
export function tubeH(g: Grid, x0: number, x1: number, y0: number, y1: number, ramp: Ramp) {
  const n = y1 - y0 + 1;
  for (let y = y0; y <= y1; y++) rect(g, x0, y, x1, y, ramp[rampIndex(y - y0, n)]);
}

/** Vertical cylinder: shaded by column (lit from the left). */
export function tubeV(g: Grid, x0: number, x1: number, y0: number, y1: number, ramp: Ramp) {
  const n = x1 - x0 + 1;
  for (let x = x0; x <= x1; x++) rect(g, x, y0, x, y1, ramp[rampIndex(x - x0, n)]);
}

type Fill = string | null | ((x: number, y: number) => string | null | undefined);

/** Filled ellipse sampled at pixel centers. A function fill can shade per pixel; `undefined` skips. */
export function ellipse(g: Grid, cx: number, cy: number, rx: number, ry: number, fill: Fill) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const c = typeof fill === "function" ? fill(x, y) : fill;
      if (c !== undefined) set(g, x, y, c);
    }
  }
}

/** Ellipse shaded by row, like tubeH. */
export function ellipseH(g: Grid, cx: number, cy: number, rx: number, ry: number, ramp: Ramp) {
  const y0 = Math.ceil(cy - ry - 0.5);
  const n = Math.floor(cy + ry - 0.5) - y0 + 1;
  ellipse(g, cx, cy, rx, ry, (_x, y) => ramp[rampIndex(y - y0, n)]);
}

/** Adds a 1px outline around every filled shape (4-neighbour, so corners come out rounded). */
export function outline(g: Grid, c = "k") {
  const src = [...g.px];
  const at = (x: number, y: number) => (inBounds(g, x, y) ? src[y * g.w + x] : null);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (at(x, y) !== null) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) set(g, x, y, c);
    }
  }
}

/** Grid -> SVG, merging horizontal runs of one colour into a single rect. */
export function toSvg(g: Grid): string {
  const rects: string[] = [];
  for (let y = 0; y < g.h; y++) {
    let x = 0;
    while (x < g.w) {
      const c = g.px[y * g.w + x];
      let end = x + 1;
      while (end < g.w && g.px[y * g.w + end] === c) end++;
      if (c) {
        const fill = PALETTE[c];
        if (!fill) throw new Error(`Unknown palette key "${c}"`);
        rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${fill}"/>`);
      }
      x = end;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" width="${g.w}" height="${g.h}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
}

export const toSprite = (g: Grid): Sprite => ({
  src: `data:image/svg+xml;utf8,${encodeURIComponent(toSvg(g))}`,
  w: g.w,
  h: g.h,
});

/** Memoizes sprite builders so each sprite is drawn once. */
export function cached<K extends string>(build: (key: K) => Grid): (key: K) => Sprite {
  const cache = new Map<K, Sprite>();
  return (key) => {
    let s = cache.get(key);
    if (!s) {
      s = toSprite(build(key));
      cache.set(key, s);
    }
    return s;
  };
}
