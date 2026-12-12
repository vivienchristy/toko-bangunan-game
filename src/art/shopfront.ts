/**
 * The shopfront on the home screen: a two-storey ruko, painted yellow and blue,
 * after Toko Bintang Utama Lestari. Left door: the shop itself (folding gate,
 * white sign with a red star). Right door: the cement store with a red banner.
 *
 * The building is one big tile-like grid (no outline). Props standing in front
 * are separate outlined sprites so they can overlap and move. Sign text is HTML
 * on top, so it stays sharp and readable.
 */
import { STAFF_SIZE, type StaffId } from "./staff";
import {
  cached,
  createGrid,
  ellipse,
  outline,
  rect,
  set,
  type Grid,
  type Sprite,
} from "./pixel";

/** 2 = both doors (desktop), 1 = the shop door only, cropped shorter (phone). */
export type FrontVariant = 1 | 2;

const FULL_W = 240;
const FULL_H = 160;
/** Rows cut off the top of the phone version. */
const PHONE_CROP = 61;

export type Box = { x: number; y: number; w: number; h: number };

// Where things are on the full drawing (before the phone crop).
const SIGN_SHOP: Box = { x: 12, y: 73, w: 101, h: 18 };
const SIGN_STORE: Box = { x: 128, y: 73, w: 101, h: 16 };
const DOOR_SHOP: Box = { x: 12, y: 99, w: 101, h: 41 };

const pick = <T>(list: readonly T[], i: number) => list[i % list.length];

function upperFloor(g: Grid, w: number) {
  rect(g, 0, 0, w - 1, 61, "A");
  // Pilasters at each party wall.
  for (const x of [0, 116, 232])
    if (x < w) rect(g, x, 0, Math.min(x + 7, w - 1), 61, "I");
  // White lines and blue panels, like the painted grid on the photo.
  rect(g, 0, 35, w - 1, 35, "w");
  rect(g, 0, 48, w - 1, 48, "w");
  for (const [x0, x1] of [
    [26, 90],
    [150, 214],
  ]) {
    if (x0 >= w) continue;
    rect(g, x0, 36, x1, 47, "I");
    rect(g, x0, 47, x1, 47, "i");
    rect(g, x0, 49, x1, 60, "I");
    // Window: white frame, dark glass, mullions and a glint.
    rect(g, x0, 4, x1, 33, "w");
    rect(g, x0 + 1, 5, x1 - 1, 32, "J");
    for (let x = x0 + 16; x < x1; x += 16) rect(g, x, 5, x, 32, "w");
    rect(g, x0 + 1, 12, x1 - 1, 12, "w");
    for (let i = 0; i < 6; i++) set(g, x0 + 4 + i, 26 - i, "G");
    rect(g, x0, 33, x1, 33, "g");
  }
  for (let x = 0; x < w; x += 58) rect(g, x, 49, x, 60, "w");
  rect(g, 0, 61, w - 1, 61, "E");
}

function canopy(g: Grid, w: number) {
  rect(g, 0, 62, w - 1, 66, "w");
  rect(g, 0, 67, w - 1, 69, "g");
  // Sagging cables along the canopy.
  for (let x = 0; x < w; x++) {
    const sag = Math.round(2 * Math.sin((Math.PI * (x % 60)) / 60));
    set(g, x, 70 + sag, "K");
    set(
      g,
      x,
      68 + Math.round(1.5 * Math.sin((Math.PI * ((x + 25) % 45)) / 45)),
      "G",
    );
  }
}

function pastelBand(g: Grid, x0: number, x1: number, colors: string[]) {
  const seg = Math.ceil((x1 - x0 + 1) / colors.length);
  colors.forEach((c, i) =>
    rect(g, x0 + i * seg, 92, Math.min(x1, x0 + i * seg + seg - 1), 97, c),
  );
}

function shopInterior(g: Grid) {
  const { x, y, w, h } = DOOR_SHOP;
  rect(g, x, y, x + w - 1, y + h - 1, "K");
  // Back shelves full of boxes.
  const boxes = ["w", "r", "y", "b", "m", "u", "q", "f"];
  for (const [row, sy] of [100, 110, 120].entries()) {
    rect(g, x + 26, sy + 8, x + w - 4, sy + 8, "C");
    for (let bx = x + 27, i = row * 3; bx < x + w - 5; bx += 4, i++) {
      const tall = 3 + (i % 3);
      rect(g, bx, sy + 8 - tall, bx + 2, sy + 7, pick(boxes, i * 5 + row));
    }
  }
  // Light bulb.
  set(g, x + 60, y, "w");
  set(g, x + 60, y + 1, "y");
  // Saws hanging by the door, red and yellow.
  for (let i = 0; i < 8; i++)
    rect(
      g,
      x + 66 + i * 4,
      y,
      x + 67 + i * 4,
      y + 7 + (i % 2),
      i % 3 ? "r" : "y",
    );
  // Blue glass display shelf on the left, lamps in boxes.
  rect(g, x + 1, y + 1, x + 22, y + h - 2, "B");
  rect(g, x + 2, y + 2, x + 21, y + h - 3, "q");
  for (let sy = y + 7; sy < y + h - 3; sy += 7) {
    rect(g, x + 2, sy, x + 21, sy, "B");
    for (let bx = x + 3, i = sy; bx < x + 21; bx += 3, i++)
      rect(g, bx, sy - 4, bx + 1, sy - 1, pick(["w", "l", "w", "m"], i));
  }
  // Glass counter and floor.
  rect(g, x + 24, y + h - 9, x + 60, y + h - 3, "j");
  rect(g, x + 24, y + h - 9, x + 60, y + h - 9, "w");
  rect(g, x, y + h - 2, x + w - 1, y + h - 1, "G");
}

function storeInterior(g: Grid) {
  const x = 128;
  const y = 99;
  const w = 101;
  const h = 41;
  rect(g, x, y, x + w - 1, y + h - 1, "z");
  rect(g, x, y, x + w - 1, y + 4, "x");
  // Stacks of cement sacks: beige with a red band, and grey ones.
  const stack = (sx: number, rows: number, body: string, band: string) => {
    for (let r = 0; r < rows; r++) {
      const sy = y + h - 3 - (r + 1) * 4;
      const off = r % 2;
      rect(g, sx + off, sy, sx + 13 + off, sy + 3, body);
      rect(g, sx + 1 + off, sy + 2, sx + 12 + off, sy + 2, band);
      set(g, sx + off, sy + 3, "c");
    }
  };
  stack(x + 3, 8, "x", "r");
  stack(x + 19, 9, "x", "r");
  stack(x + 35, 6, "w", "b");
  // Gypsum boards leaning in the middle.
  for (let i = 0; i < 5; i++)
    rect(
      g,
      x + 54 + i * 2,
      y + 8 + i,
      x + 55 + i * 2,
      y + h - 3,
      i % 2 ? "w" : "g",
    );
  stack(x + 68, 9, "G", "w");
  stack(x + 84, 8, "g", "r");
  rect(g, x, y + h - 2, x + w - 1, y + h - 1, "v");
}

function groundFloor(g: Grid, w: number) {
  rect(g, 0, 71, w - 1, 141, "I");
  rect(g, 0, 71, w - 1, 72, "i");
  // Shop sign: white board with a red star (text is HTML on top).
  const s = SIGN_SHOP;
  rect(g, s.x, s.y, s.x + s.w - 1, s.y + s.h - 1, "G");
  rect(g, s.x + 1, s.y + 1, s.x + s.w - 2, s.y + s.h - 2, "w");
  star(g, s.x + 10, s.y + 9, 6);
  pastelBand(g, 10, 114, ["j", "x", "u"]);
  shopInterior(g);
  // Brass door frame.
  rect(g, 10, 98, 114, 98, "N");
  rect(g, 10, 98, 11, 139, "N");
  rect(g, 113, 98, 114, 139, "N");
  if (w > 124) {
    const b = SIGN_STORE;
    rect(g, b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, "r");
    rect(g, b.x, b.y + b.h - 1, b.x + b.w - 1, b.y + b.h - 1, "R");
    for (let x = b.x; x < b.x + b.w; x++)
      rect(g, x, b.y + b.h, x, b.y + b.h + 1 + (x % 2), x % 2 ? "y" : "Y");
    pastelBand(g, 126, 230, ["j", "Q", "x", "u"]);
    storeInterior(g);
    // The store's gate is folded back to both sides.
    for (const gx of [126, 222])
      for (let x = gx; x < gx + 8; x++)
        rect(g, x, 98, x, 139, x % 2 ? "N" : "P");
  }
}

/** Five-point star, filled by testing each pixel centre against the outline. */
function star(g: Grid, cx: number, cy: number, r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  const inside = (px: number, py: number) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
        hit = !hit;
    }
    return hit;
  };
  for (let y = cy - r - 1; y <= cy + r + 1; y++)
    for (let x = cx - r - 1; x <= cx + r + 1; x++)
      if (inside(x + 0.5, y + 0.5)) set(g, x, y, "r");
  // Little rays around it.
  for (const [dx, dy] of [
    [-8, -3],
    [8, -3],
    [-7, 5],
    [7, 5],
    [0, -9],
  ])
    set(g, cx + dx, cy + dy, "R");
}

function pavement(g: Grid, w: number) {
  rect(g, 0, 140, w - 1, 149, "U");
  for (let x = 0; x < w; x += 12) rect(g, x, 140, x, 146, "v");
  rect(g, 0, 140, w - 1, 140, "v");
  rect(g, 0, 147, w - 1, 149, "v");
  rect(g, 0, 150, w - 1, FULL_H - 1, "G");
  for (let x = 3; x < w; x += 7) set(g, x, 153 + (x % 5), "g");
}

export const facadeSprite = cached((key: `${FrontVariant}`) => {
  const variant = Number(key) as FrontVariant;
  const w = variant === 2 ? FULL_W : 124;
  const g = createGrid(w, FULL_H);
  upperFloor(g, w);
  canopy(g, w);
  groundFloor(g, w);
  pavement(g, w);
  if (variant === 2) return g;
  const crop = createGrid(w, FULL_H - PHONE_CROP);
  crop.px = g.px.slice(PHONE_CROP * w);
  return crop;
});

// ---------- Props in front of the shop ----------

export type PropId =
  "ac" | "plant" | "plantTall" | "tank" | "barrow" | "tiles" | "pails";

const propSprite = cached((id: PropId) => {
  switch (id) {
    case "ac": {
      const g = createGrid(18, 13);
      rect(g, 1, 1, 16, 11, "w");
      rect(g, 1, 10, 16, 11, "g");
      ellipse(g, 6, 6, 4, 4, "g");
      ellipse(g, 6, 6, 2.2, 2.2, "G");
      for (let y = 3; y < 10; y += 2) rect(g, 12, y, 15, y, "g");
      outline(g);
      return g;
    }
    case "plant":
    case "plantTall": {
      const tall = id === "plantTall";
      const g = createGrid(20, tall ? 28 : 22);
      const base = g.h - 1;
      rect(g, 5, base - 6, 14, base - 1, "G");
      rect(g, 4, base - 7, 15, base - 6, "K");
      const leaves: [number, number, number][] = tall
        ? [
            [10, 6, 0],
            [5, 10, -1],
            [15, 10, 1],
            [7, 15, -1],
            [13, 15, 1],
            [10, 13, 0],
          ]
        : [
            [10, 6, 0],
            [5, 9, -1],
            [15, 9, 1],
            [10, 11, 0],
          ];
      for (const [lx, ly] of leaves) {
        ellipse(g, lx, ly, 3, 2.2, "m");
        set(g, lx, ly, "Q");
        set(g, lx - 1, ly, "Q");
        set(g, lx + 1, ly + 1, "M");
      }
      rect(g, 9, base - 12, 10, base - 8, "M");
      outline(g);
      return g;
    }
    case "tank": {
      const g = createGrid(16, 22);
      for (let x = 2; x <= 13; x++)
        rect(g, x, 3, x, 20, x < 5 ? "j" : x > 10 ? "n" : "Z");
      rect(g, 3, 1, 12, 2, "K");
      for (const y of [6, 12, 18]) rect(g, 2, y, 13, y, "B");
      for (let i = 0; i < 4; i++) set(g, 4 + i, 8 + i * 2, "w");
      outline(g);
      return g;
    }
    case "barrow": {
      const g = createGrid(30, 22);
      // Tray, handles, wheel.
      for (let y = 4; y <= 11; y++)
        rect(
          g,
          2 + (y - 4),
          y,
          22 - Math.floor((y - 4) / 2),
          y,
          y < 6 ? "X" : y > 9 ? "m" : "X",
        );
      rect(g, 3, 4, 22, 4, "Q");
      rect(g, 18, 9, 28, 10, "m");
      rect(g, 26, 8, 28, 9, "K");
      ellipse(g, 8, 16, 4, 4, "K");
      ellipse(g, 8, 16, 1.5, 1.5, "G");
      rect(g, 16, 12, 17, 20, "m");
      outline(g);
      return g;
    }
    case "tiles": {
      // Sample-tile stand: tiles shown on point, like at the shop door.
      const g = createGrid(18, 30);
      rect(g, 2, 2, 2, 27, "G");
      rect(g, 15, 2, 15, 27, "G");
      rect(g, 2, 2, 15, 2, "G");
      rect(g, 1, 27, 16, 28, "g");
      const tiles: [string, string][] = [
        ["W", "c"],
        ["g", "G"],
        ["z", "C"],
      ];
      tiles.forEach(([face, line], i) => {
        const cx = 8.5;
        const cy = 8 + i * 7.5;
        for (let y = Math.floor(cy - 6); y <= cy + 6; y++)
          for (let x = 2; x <= 15; x++) {
            const d = Math.abs(x + 0.5 - cx) / 7 + Math.abs(y + 0.5 - cy) / 5.5;
            if (d <= 1) set(g, x, y, d > 0.7 ? line : face);
          }
      });
      outline(g);
      return g;
    }
    case "pails": {
      const g = createGrid(24, 22);
      const pail = (x: number, y: number, body: string, label: string) => {
        rect(g, x, y, x + 8, y + 8, body);
        rect(g, x + 1, y + 3, x + 7, y + 5, label);
        rect(g, x, y, x + 8, y, "g");
      };
      pail(1, 12, "r", "w");
      pail(11, 12, "w", "r");
      pail(6, 2, "l", "w");
      outline(g);
      return g;
    }
  }
});

export type PlacedProp = {
  id: PropId;
  sprite: Sprite;
  box: Box;
  sway?: boolean;
};
export type PlacedStaff = { id: StaffId; box: Box };
export type FrontLayout = {
  w: number;
  h: number;
  props: PlacedProp[];
  signShop: Box;
  signStore: Box | null;
  doorShop: Box;
  staff: PlacedStaff[];
};

/** Where the props, signs and door sit, in the drawing's own pixels. */
export function frontLayout(variant: FrontVariant): FrontLayout {
  const crop = variant === 2 ? 0 : PHONE_CROP;
  const place = (
    id: PropId,
    x: number,
    bottom: number,
    sway = false,
  ): PlacedProp => {
    const sprite = propSprite(id);
    return {
      id,
      sprite,
      box: { x, y: bottom - sprite.h - crop, w: sprite.w, h: sprite.h },
      sway,
    };
  };
  const shift = (b: Box): Box => ({ ...b, y: b.y - crop });
  const props =
    variant === 2
      ? [
          place("ac", 99, 20),
          place("ac", 99, 35),
          place("plantTall", -2, 149, true),
          place("pails", 84, 147),
          place("plant", 100, 150, true),
          place("tiles", 130, 146),
          place("tiles", 146, 147),
          place("tank", 182, 146),
          place("barrow", 204, 150),
          place("plant", 112, 151, true),
        ]
      : [
          place("plantTall", -2, 149, true),
          place("pails", 84, 147),
          place("plant", 104, 151, true),
        ];
  return {
    w: variant === 2 ? FULL_W : 124,
    h: FULL_H - crop,
    props,
    signShop: shift(SIGN_SHOP),
    signStore: variant === 2 ? SIGN_STORE : null,
    doorShop: shift(DOOR_SHOP),
    staff: (
      [
        ["boy", 26, 146],
        ["owner", 45, 148],
        ["girl", 64, 146],
      ] as const
    ).map(([id, x, bottom]) => ({
      id,
      box: { x, y: bottom - STAFF_SIZE.h - crop, ...STAFF_SIZE },
    })),
  };
}
