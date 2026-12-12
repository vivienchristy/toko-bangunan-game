/**
 * The shop seen from above (desktop): the kasir at the back, racks along the
 * left and right, the counter where customers wait in the middle, and the
 * street door at the bottom. Laid out loosely after Toko Bintang Utama Lestari.
 *
 * Everything is in art pixels. The floor is one picture; racks, the kasir and
 * the counter are separate sprites so people can stand in front of or behind
 * them (sorted by where their feet are).
 */
import type { CategoryId } from "../game/types";
import type { ZoneId } from "./interior";
import {
  cached,
  createGrid,
  ellipse,
  outline,
  rect,
  set,
  type Grid,
} from "./pixel";

/** The smallest the shop gets; it grows wider or deeper to fill the screen area. */
export const MAP_MIN = { w: 176, h: 150 };
const MAP_MAX = { w: 264, h: 232 };

export type Pt = { x: number; y: number };
export type Box = { x: number; y: number; w: number; h: number };
export type PropId = CategoryId | "kasir" | "etalase" | "stok";

const RACK_W = 42;
const RACK_H = 28;
const SIZE: Record<PropId, { w: number; h: number }> = {
  pipa: { w: RACK_W, h: RACK_H },
  paku: { w: RACK_W, h: RACK_H },
  semen: { w: RACK_W, h: RACK_H },
  listrik: { w: RACK_W, h: RACK_H },
  cat: { w: RACK_W, h: RACK_H },
  stok: { w: RACK_W, h: RACK_H },
  kasir: { w: 48, h: 22 },
  etalase: { w: 52, h: 15 },
};
/** The top of the floor (below the back wall), and how far feet can go. */
const WALL_H = 18;
const FOOT = { half: 5, h: 1 };

export type MapLayout = {
  w: number;
  h: number;
  props: Record<PropId, Box>;
  /** Where the shopkeeper stands to use a zone: just in front of it. */
  stand: Record<ZoneId, Pt>;
  /** Where the owner sits behind the kasir (feet, hidden by the desk). */
  owner: Pt;
  /** Where waiting customers stand: behind the counter, feet at this line. */
  queue: { x: number; w: number; feetY: number };
  /** Where a customer stands to pay: in front of the kasir, facing the owner. */
  pay: Pt;
  /** Just inside the street door, and just outside it. */
  door: Pt;
  street: Pt;
};

const bottom = (b: Box) => b.y + b.h - 1;
const even = (n: number) => 2 * Math.round(n / 2);

/** How big the shop is (in art pixels) to fill an area of this shape. */
export function mapSizeFor(areaW: number, areaH: number) {
  if (areaW <= 0 || areaH <= 0) return MAP_MIN;
  const art = Math.min(areaW / MAP_MIN.w, areaH / MAP_MIN.h);
  return {
    w: Math.min(MAP_MAX.w, even(areaW / art)),
    h: Math.min(MAP_MAX.h, even(areaH / art)),
  };
}

const layouts = new Map<string, MapLayout>();

/** Where everything is in a shop of this size: racks at the sides, the rest centred. */
export function mapLayout(w: number, h: number): MapLayout {
  const key = `${w}x${h}`;
  const hit = layouts.get(key);
  if (hit) return hit;
  const mid = w / 2;
  const rows = [20, Math.round((20 + h - 48) / 2), h - 48];
  const colL = 8;
  const colR = w - 8 - RACK_W;
  const at = (id: PropId, x: number, y: number): Box => ({ x, y, ...SIZE[id] });
  const props: Record<PropId, Box> = {
    pipa: at("pipa", colL, rows[0]),
    paku: at("paku", colL, rows[1]),
    semen: at("semen", colL, rows[2]),
    listrik: at("listrik", colR, rows[0]),
    cat: at("cat", colR, rows[1]),
    stok: at("stok", colR, rows[2]),
    kasir: at("kasir", mid - 24, 22),
    etalase: at("etalase", mid - 26, rows[1] + 14),
  };
  const below = (b: Box): Pt => ({ x: b.x + b.w / 2, y: bottom(b) + 9 });
  const e = props.etalase;
  const layout: MapLayout = {
    w,
    h,
    props,
    stand: {
      pipa: below(props.pipa),
      paku: below(props.paku),
      semen: below(props.semen),
      listrik: below(props.listrik),
      cat: below(props.cat),
      // Serving: at the left end of the counter, so the customers stay in view.
      kasir: { x: e.x - 6, y: bottom(e) + 2 },
    },
    owner: { x: mid + 8, y: 36 },
    queue: { x: e.x, w: e.w, feetY: e.y + 4 },
    pay: { x: mid + 8, y: bottom(props.kasir) + 8 },
    door: { x: mid, y: h - 8 },
    street: { x: mid, y: h + 26 },
  };
  layouts.set(key, layout);
  return layout;
}

/** Can someone stand with their feet here? Not in a wall, not in the furniture. */
export function blocked(l: MapLayout, p: Pt): boolean {
  if (
    p.x - FOOT.half < 3 ||
    p.x + FOOT.half > l.w - 3 ||
    p.y - FOOT.h < WALL_H + 6 ||
    p.y > l.h - 5
  )
    return true;
  return Object.values(l.props).some(
    (b) =>
      p.x + FOOT.half > b.x &&
      p.x - FOOT.half < b.x + b.w &&
      p.y > b.y &&
      p.y - FOOT.h < b.y + b.h,
  );
}

/** Which zone someone standing here can use, if any: the rack in front of them, or the customers. */
export function zoneAt(l: MapLayout, p: Pt): ZoneId | null {
  for (const [id, s] of Object.entries(l.stand) as [ZoneId, Pt][]) {
    if (id === "kasir") continue;
    const b = l.props[id as CategoryId];
    if (
      Math.abs(p.x - s.x) <= b.w / 2 &&
      p.y > bottom(b) &&
      p.y <= bottom(b) + 16
    )
      return id;
  }
  const e = l.props.etalase;
  const k = l.stand.kasir;
  const nearCounter =
    p.x > e.x - 14 &&
    p.x < e.x + e.w + 14 &&
    p.y > bottom(e) &&
    p.y <= bottom(e) + 16;
  if (nearCounter || Math.hypot(p.x - k.x, p.y - k.y) < 12) return "kasir";
  return null;
}

const CELL = 2;
const TURN_COST = 4;
const STEPS: Pt[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/**
 * The way from one spot to another as corner points, found on a 2px grid:
 * the shortest walk that never goes through furniture, preferring few turns
 * so the shopkeeper walks in clean straight lines.
 */
export function mapPath(l: MapLayout, from: Pt, to: Pt): Pt[] {
  if (from.x === to.x && from.y === to.y) return [];
  const cw = Math.floor(l.w / CELL);
  const ch = Math.floor(l.h / CELL);
  const free = (cx: number, cy: number) =>
    cx >= 0 &&
    cy >= 0 &&
    cx < cw &&
    cy < ch &&
    !blocked(l, { x: cx * CELL, y: cy * CELL });
  // The nearest open cell to a point.
  const snap = (p: Pt) => {
    const c = { x: Math.round(p.x / CELL), y: Math.round(p.y / CELL) };
    for (let r = 0; r < 12; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if (
            Math.max(Math.abs(dx), Math.abs(dy)) === r &&
            free(c.x + dx, c.y + dy)
          )
            return { x: c.x + dx, y: c.y + dy };
    return c;
  };
  const a = snap(from);
  const b = snap(to);
  // Dijkstra over (cell, heading) with a bucket queue: cost = steps + turns.
  const idx = (cx: number, cy: number, d: number) => (cy * cw + cx) * 4 + d;
  const dist = new Float64Array(cw * ch * 4).fill(Infinity);
  const prev = new Int32Array(cw * ch * 4).fill(-1);
  const buckets: number[][] = [];
  const push = (i: number, c: number) => (buckets[c] ??= []).push(i);
  for (let d = 0; d < 4; d++) {
    dist[idx(a.x, a.y, d)] = 0;
    push(idx(a.x, a.y, d), 0);
  }
  let end = -1;
  for (let c = 0; c < buckets.length && end < 0; c++) {
    for (const i of buckets[c] ?? []) {
      if (dist[i] !== c) continue;
      const d = i % 4;
      const cell = (i - d) / 4;
      const cx = cell % cw;
      const cy = (cell - cx) / cw;
      if (cx === b.x && cy === b.y) {
        end = i;
        break;
      }
      for (let nd = 0; nd < 4; nd++) {
        const nx = cx + STEPS[nd].x;
        const ny = cy + STEPS[nd].y;
        if (!free(nx, ny)) continue;
        const ni = idx(nx, ny, nd);
        const nc = c + 1 + (nd === d || c === 0 ? 0 : TURN_COST);
        if (nc < dist[ni]) {
          dist[ni] = nc;
          prev[ni] = i;
          push(ni, nc);
        }
      }
    }
  }
  if (end < 0) return [to];
  // Walk back, keeping only the corners.
  const cells: Pt[] = [];
  for (let i = end; i >= 0; i = prev[i]) {
    const cell = (i - (i % 4)) / 4;
    cells.push({ x: (cell % cw) * CELL, y: Math.floor(cell / cw) * CELL });
  }
  cells.reverse();
  const pts: Pt[] = [];
  for (let i = 1; i < cells.length; i++) {
    const p = cells[i - 1];
    const n = cells[i + 1];
    const c = cells[i];
    const turn = n && (p.x === c.x) !== (c.x === n.x);
    if (turn) pts.push(c);
  }
  const last = cells[cells.length - 1];
  if (last && (last.x !== to.x || last.y !== to.y)) pts.push(last);
  pts.push(to);
  const start = cells[0];
  if (start && (start.x !== from.x || start.y !== from.y)) pts.unshift(start);
  // Drop zero-length legs.
  return pts.filter((p, i) => {
    const q = i === 0 ? from : pts[i - 1];
    return p.x !== q.x || p.y !== q.y;
  });
}

const pick = <T>(list: readonly T[], i: number) => list[i % list.length];

/** The floor, walls and door of a shop this size (`"176x150"`), without anything standing on them. */
export const mapFloor = cached((key: `${number}x${number}`) => {
  const [W, H] = key.split("x").map(Number);
  const l = mapLayout(W, H);
  const mid = W / 2;
  const g = createGrid(W, H);
  // Ceramic floor.
  rect(g, 0, 0, W - 1, H - 1, "U");
  for (let y = 18; y < H; y += 12) rect(g, 0, y, W - 1, y, "v");
  for (let x = (mid % 12) + 5; x < W; x += 12) rect(g, x, 18, x, H - 1, "v");
  // Back wall with goods on high shelves and the shop's star.
  rect(g, 0, 0, W - 1, 17, "W");
  rect(g, 0, 0, W - 1, 1, "V");
  rect(g, 0, 16, W - 1, 17, "V");
  for (const sy of [7, 13]) {
    rect(g, 2, sy, W - 3, sy, "C");
    for (let x = 4; x < W - 4; x += 5) {
      if (x > mid - 16 && x < mid + 16) continue;
      rect(
        g,
        x,
        sy - 3 - ((x + sy) % 2),
        x + 3,
        sy - 1,
        pick(["w", "b", "y", "r", "m", "o", "g"], x + sy),
      );
    }
  }
  // The star sign over the kasir.
  rect(g, mid - 12, 3, mid + 12, 12, "w");
  rect(g, mid - 12, 3, mid + 12, 3, "r");
  ellipse(g, mid - 4, 8, 3, 3, "r");
  rect(g, mid + 1, 6, mid + 10, 6, "R");
  rect(g, mid + 1, 9, mid + 8, 9, "G");
  // Side walls.
  rect(g, 0, 0, 1, H - 1, "V");
  rect(g, W - 2, 0, W - 1, H - 1, "V");
  // Front wall and the open street door with a mat.
  rect(g, 0, H - 4, W - 1, H - 1, "V");
  rect(g, mid - 18, H - 4, mid + 18, H - 1, "q");
  rect(g, mid - 18, H - 2, mid + 18, H - 1, "G");
  rect(g, mid - 10, H - 9, mid + 10, H - 5, "e");
  rect(g, mid - 9, H - 8, mid + 9, H - 6, "C");
  // Soft shadows under the big furniture.
  for (const b of Object.values(l.props))
    rect(g, b.x + 2, bottom(b) + 1, b.x + b.w - 1, bottom(b) + 2, "v");
  return g;
});

/** A steel rack seen from the front and a little above: top, three shelves. */
function rackFrame(g: Grid, w: number, h: number) {
  rect(g, 0, 0, w - 1, 4, "g");
  rect(g, 0, 0, w - 1, 0, "w");
  rect(g, 0, 5, w - 1, h - 1, "G");
  rect(g, 2, 5, w - 3, h - 2, "K");
  for (const y of [12, 19, 26]) rect(g, 1, y, w - 2, y, "g");
}

function rack(id: PropId, w: number, h: number): Grid {
  const g = createGrid(w, h);
  const shelves = [11, 18, 25];
  if (id === "semen" || id === "stok") {
    // A pallet of sacks: rows seen from above, then the front ones.
    rect(g, 0, h - 3, w - 1, h - 1, "C");
    rect(g, 0, h - 2, w - 1, h - 2, "e");
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        const x = 1 + c * 13 + (r % 2) * 2;
        const y = 2 + r * 6;
        const body =
          id === "semen"
            ? pick(["x", "w", "x"], c + r)
            : pick(["z", "x"], c + r);
        rect(g, x, y, x + 11, y + 5, body);
        rect(g, x + 1, y + 3, x + 10, y + 3, id === "semen" ? "r" : "c");
        set(g, x + 11, y + 5, "c");
      }
    if (id === "stok") {
      // A wheelbarrow parked by the pile.
      rect(g, w - 15, 4, w - 3, 8, "X");
      ellipse(g, w - 9, 11, 2, 2, "k");
    }
    return g;
  }
  rackFrame(g, w, h);
  shelves.forEach((y, r) => {
    for (let i = 0; i < 9; i++) {
      const x = 3 + i * 4;
      if (x + 3 > w - 3) continue;
      if (id === "pipa") {
        rect(g, 3, y - 4, w - 4, y - 3, r === 1 ? "g" : "w");
        rect(g, 3, y - 2, w - 4, y - 1, "w");
        if (i % 3 === 0) rect(g, x, y - 5, x + 2, y - 3, "b");
      } else if (id === "paku") {
        rect(
          g,
          x,
          y - 4,
          x + 2,
          y - 1,
          r === 2 ? "B" : pick(["r", "y", "b", "G", "o"], i + r),
        );
        if (r === 2) set(g, x + 1, y - 3, "w");
      } else if (id === "cat") {
        rect(g, x, y - 5, x + 2, y - 1, "w");
        rect(
          g,
          x,
          y - 4,
          x + 2,
          y - 3,
          pick(["b", "y", "r", "t", "l", "o", "m"], i + r * 2),
        );
      } else if (id === "listrik") {
        rect(
          g,
          x,
          y - 5 + (i % 2),
          x + 2,
          y - 1,
          pick(["w", "y", "w", "l", "w", "m"], i + r),
        );
      }
    }
  });
  if (id === "listrik") {
    // Glass doors.
    for (let y = 6; y < h - 2; y++)
      if (y % 7 === 2) set(g, 5 + (y % 3), y, "w");
    rect(g, w / 2, 5, w / 2, h - 2, "g");
  }
  return g;
}

function kasir(w: number, h: number): Grid {
  const g = createGrid(w, h);
  // Desk top with the till and a pile of nota, then the panelled front.
  rect(g, 0, 8, w - 1, 11, "w");
  rect(g, 0, 8, w - 1, 8, "j");
  rect(g, 4, 2, 13, 8, "G");
  rect(g, 5, 3, 12, 5, "J");
  rect(g, 6, 6, 11, 7, "g");
  for (let i = 0; i < 4; i++)
    rect(g, w - 12, 7 - i, w - 5, 7 - i, i % 2 ? "w" : "f");
  rect(g, 0, 12, w - 1, h - 1, "C");
  rect(g, 0, 12, w - 1, 13, "e");
  for (let x = 3; x < w - 4; x += 11) rect(g, x, 15, x + 8, h - 3, "c");
  return g;
}

function etalase(w: number, h: number): Grid {
  const g = createGrid(w, h);
  // A low glass counter with small goods inside.
  rect(g, 0, 0, w - 1, 3, "j");
  rect(g, 0, 0, w - 1, 0, "w");
  rect(g, 0, 4, w - 1, h - 1, "J");
  rect(g, 1, 5, w - 2, h - 3, "n");
  for (let i = 0; i < 11; i++)
    rect(
      g,
      3 + i * 4,
      8 + (i % 2),
      5 + i * 4,
      11,
      pick(["w", "y", "r", "b", "o", "g"], i),
    );
  rect(g, 0, h - 2, w - 1, h - 1, "C");
  for (let x = 4; x < w - 2; x += 9) set(g, x, 5, "w");
  return g;
}

/** One piece of furniture as an outlined sprite. */
export const mapProp = cached((id: PropId) => {
  const { w, h } = SIZE[id];
  const g =
    id === "kasir"
      ? kasir(w, h)
      : id === "etalase"
        ? etalase(w, h)
        : rack(id, w, h);
  outline(g);
  return g;
});
