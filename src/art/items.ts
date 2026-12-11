/** Item sprites, 16×16. Each draws fills only; outline() adds the ink border. */
import { RAMP } from "./palette";
import { cached, createGrid, ellipse, ellipseH, outline, rect, set, tubeH, tubeV, type Grid } from "./pixel";

const PVC = RAMP.pvc;
const PVC_DARK = ["b", "B", "n"] as const;

type Draw = (g: Grid) => void;

const pipe =
  (thick: number): Draw =>
  (g) => {
    const y0 = 8 - Math.ceil(thick / 2);
    const y1 = y0 + thick - 1;
    tubeH(g, 1, 14, y0, y1, PVC);
    rect(g, 13, y0 + 1, 13, y1, "B");
    rect(g, 14, y0, 14, y1, "n"); // open end
  };

const sok =
  (big: boolean): Draw =>
  (g) => {
    if (big) {
      tubeH(g, 2, 4, 3, 11, PVC);
      tubeH(g, 5, 10, 4, 10, PVC);
      tubeH(g, 11, 13, 3, 11, PVC);
      rect(g, 13, 4, 13, 10, "n");
    } else {
      tubeH(g, 3, 5, 4, 10, PVC);
      tubeH(g, 6, 9, 5, 9, PVC);
      tubeH(g, 10, 12, 4, 10, PVC);
      rect(g, 12, 5, 12, 9, "n");
    }
  };

const knee =
  (big: boolean): Draw =>
  (g) => {
    if (big) {
      tubeV(g, 2, 6, 3, 10, PVC);
      tubeH(g, 2, 11, 6, 10, PVC);
      tubeV(g, 1, 7, 1, 3, PVC);
      tubeH(g, 11, 14, 5, 11, PVC);
      rect(g, 2, 1, 6, 1, "n");
      rect(g, 14, 6, 14, 10, "n");
    } else {
      tubeV(g, 3, 6, 3, 9, PVC);
      tubeH(g, 3, 11, 6, 9, PVC);
      tubeV(g, 2, 7, 1, 3, PVC);
      tubeH(g, 11, 13, 5, 10, PVC);
      rect(g, 3, 1, 6, 1, "n");
      rect(g, 13, 6, 13, 9, "n");
    }
  };

const tee: Draw = (g) => {
  tubeV(g, 6, 9, 3, 11, PVC);
  tubeH(g, 1, 14, 8, 11, PVC);
  tubeH(g, 1, 3, 7, 12, PVC);
  tubeH(g, 12, 14, 7, 12, PVC);
  tubeV(g, 5, 10, 1, 3, PVC);
  rect(g, 1, 8, 1, 11, "n");
  rect(g, 14, 8, 14, 11, "n");
  rect(g, 6, 1, 9, 1, "n");
};

/** Female thread: a PVC socket with a brass threaded insert. */
const sokDratDalam: Draw = (g) => {
  tubeH(g, 2, 4, 4, 10, PVC);
  tubeH(g, 5, 8, 5, 9, PVC);
  tubeH(g, 9, 13, 3, 11, RAMP.brass);
  for (let y = 5; y <= 9; y++) {
    set(g, 13, y, y % 2 ? "n" : "a");
    set(g, 12, y, y % 2 ? "a" : "Y");
  }
};

/** Male thread: a PVC socket with a threaded nipple sticking out. */
const sokDratLuar: Draw = (g) => {
  tubeH(g, 1, 3, 4, 10, PVC);
  tubeH(g, 4, 7, 5, 9, PVC);
  for (let x = 8; x <= 14; x++) tubeH(g, x, x, 6, 9, x % 2 ? PVC_DARK : PVC);
  rect(g, 14, 7, 14, 8, "n");
};

const dop: Draw = (g) => {
  tubeH(g, 3, 4, 3, 11, PVC);
  tubeH(g, 5, 10, 4, 10, PVC);
  tubeH(g, 11, 11, 5, 9, PVC);
  tubeH(g, 12, 12, 6, 8, PVC);
  rect(g, 3, 4, 3, 10, "n");
};

const kran: Draw = (g) => {
  const CH = RAMP.chrome;
  for (let x = 1; x <= 3; x++) tubeH(g, x, x, 6, 8, x % 2 ? (["g", "G", "G"] as const) : CH);
  ellipseH(g, 7, 7.5, 3.5, 3, CH);
  tubeH(g, 9, 12, 6, 8, CH);
  tubeV(g, 11, 13, 8, 12, CH);
  rect(g, 11, 13, 13, 13, "G");
  rect(g, 6, 3, 7, 4, "G"); // stem
  tubeH(g, 2, 11, 1, 2, ["g", "g", "G"]); // lever
  rect(g, 6, 1, 7, 1, "r");
};

const stopKran: Draw = (g) => {
  tubeH(g, 1, 14, 8, 11, PVC);
  ellipseH(g, 7.5, 9.5, 4, 3.5, PVC);
  rect(g, 1, 8, 1, 11, "n");
  rect(g, 14, 8, 14, 11, "n");
  rect(g, 7, 4, 8, 5, "G"); // stem
  tubeH(g, 2, 13, 2, 3, RAMP.red); // handle
};

const lem: Draw = (g) => {
  tubeV(g, 4, 11, 5, 14, RAMP.chrome);
  tubeV(g, 4, 11, 8, 11, RAMP.orange);
  rect(g, 5, 9, 7, 9, "w");
  rect(g, 5, 10, 9, 10, "w");
  tubeH(g, 5, 10, 3, 4, ["g", "g", "G"]); // lid
  rect(g, 7, 1, 8, 2, "r"); // brush cap
  set(g, 7, 1, "f");
};

const seal: Draw = (g) => {
  ellipse(g, 8, 8, 6.5, 6.5, (x, y) => {
    const dx = x + 0.5 - 8;
    const dy = y + 0.5 - 8;
    const d = Math.hypot(dx, dy);
    if (d <= 1.8) return null; // hole
    if (d <= 3.4) return dx + dy > 1 ? "Y" : "y"; // plastic core
    if (dx + dy > 4) return "g";
    if (dx + dy < -6) return "w";
    return d > 5.6 && dx + dy > 0 ? "g" : "w";
  });
  set(g, 4, 4, "w");
};

const DRAW: Record<string, Draw> = {
  "pipa-1/2": pipe(3),
  "pipa-3/4": pipe(5),
  "sok-1/2": sok(false),
  "sok-3/4": sok(true),
  "knee-1/2": knee(false),
  "knee-3/4": knee(true),
  "tee-1/2": tee,
  "sdd-1/2": sokDratDalam,
  "sdl-1/2": sokDratLuar,
  "dop-1/2": dop,
  "kran-1/2": kran,
  "stopkran-1/2": stopKran,
  lem,
  seal,
};

export const ITEM_SPRITE_IDS = Object.keys(DRAW);

export const itemSprite = cached((id: string) => {
  const draw = DRAW[id];
  if (!draw) throw new Error(`No sprite for item "${id}"`);
  const g = createGrid(16, 16);
  draw(g);
  outline(g);
  return g;
});
