/** Item sprites, 16×16. Each draws fills only; outline() adds the ink border. */
import { RAMP } from "./palette";
import { cached, createGrid, ellipse, ellipseH, outline, rect, set, tubeH, tubeV, type Grid, type Ramp } from "./pixel";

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

/* ---------- semen: cement, sand, bricks, tiles, grout, rebar ---------- */

const CH = RAMP.chrome;
const WOOD = ["z", "c", "C"] as const;

/** Every pixel inside a ring between radii r0 and r1, shaded by the callback. */
const ring = (g: Grid, cx: number, cy: number, r1: number, r0: number, fill: (dx: number, dy: number, d: number) => string, sy = 1) =>
  ellipse(g, cx, cy, r1, r1 * sy, (x, y) => {
    const dx = x + 0.5 - cx;
    const dy = (y + 0.5 - cy) / sy;
    const d = Math.hypot(dx, dy);
    return d <= r0 ? undefined : fill(dx, dy, d);
  });

const semen: Draw = (g) => {
  rect(g, 2, 3, 13, 14, "g");
  rect(g, 2, 3, 3, 14, "w");
  rect(g, 12, 3, 13, 14, "G");
  rect(g, 3, 2, 12, 2, "w"); // pillowy top
  for (let x = 3; x <= 12; x += 2) set(g, x, 3, "G"); // stitched seam
  tubeH(g, 2, 13, 7, 10, RAMP.red); // printed band
  rect(g, 4, 8, 5, 9, "w");
  rect(g, 7, 8, 7, 9, "w");
  rect(g, 9, 8, 10, 8, "w");
  rect(g, 10, 9, 10, 9, "w");
  rect(g, 3, 14, 12, 14, "G");
  for (const [x, y] of [[2, 3], [13, 3], [2, 14], [13, 14]]) set(g, x, y, null);
};

const pasir: Draw = (g) => {
  // woven sack: cross-hatched plastic with a green printed stripe
  for (let y = 7; y <= 14; y++)
    for (let x = 2; x <= 13; x++) set(g, x, y, x > 11 ? ((x + y) % 2 ? "V" : "g") : (x + y) % 2 ? "w" : "W");
  tubeH(g, 2, 13, 11, 12, ["m", "M", "M"]);
  rect(g, 1, 6, 14, 7, "W"); // folded rim
  rect(g, 1, 7, 14, 7, "V");
  // sand heaped above the rim
  ellipse(g, 7.5, 6, 6, 4.2, (x, y) => (y > 5 ? undefined : RAMP.sand[x + y < 8 ? 0 : x + y > 15 ? 2 : 1]));
  for (const [x, y] of [[5, 3], [8, 2], [10, 4], [4, 5], [7, 5], [12, 5], [9, 5]]) set(g, x, y, "c");
  set(g, 6, 2, "w");
  for (const [x, y] of [[2, 14], [13, 14]]) set(g, x, y, null);
};

/** A brick, x0..x1 wide and 3 rows tall from y. */
const brick = (g: Grid, x0: number, x1: number, y: number) => {
  tubeH(g, x0, x1, y, y + 2, RAMP.red);
  set(g, x1, y + 1, "R");
};
const bata: Draw = (g) => {
  brick(g, 4, 11, 4);
  brick(g, 2, 7, 8);
  brick(g, 8, 13, 8);
  brick(g, 1, 5, 12);
  brick(g, 6, 10, 12);
  brick(g, 11, 14, 12);
  rect(g, 4, 7, 11, 7, "R"); // mortar shadow lines
  rect(g, 2, 11, 13, 11, "R");
};

/** One square floor tile with a corner-and-centre motif and a visible edge. */
const tile = (g: Grid, x0: number, y0: number, n: number) => {
  const x1 = x0 + n - 1;
  const y1 = y0 + n - 1;
  rect(g, x0, y0, x1, y1, "W");
  rect(g, x0, y0, x1, y0, "w");
  rect(g, x0, y1 + 1, x1, y1 + 1, "C"); // edge
  rect(g, x1 + 1, y0 + 1, x1 + 1, y1 + 1, "C");
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) set(g, x, y, "c");
  const cx = (x0 + x1) / 2 + 0.5;
  const cy = (y0 + y1) / 2 + 0.5;
  ellipse(g, cx, cy, 2.4, 2.4, "V");
  ellipse(g, cx, cy, 1.1, 1.1, "c");
  set(g, x0 + 1, y0 + 1, "w");
  set(g, x0 + 2, y0 + 1, "w");
};
const keramik: Draw = (g) => {
  tile(g, 5, 1, 9);
  tile(g, 1, 5, 9);
};

const nat: Draw = (g) => {
  tubeV(g, 4, 11, 4, 14, ["w", "w", "g"]);
  for (let x = 4; x <= 11; x++) set(g, x, 3, x % 2 ? "g" : "w"); // crimped seal
  for (let x = 4; x <= 11; x += 2) set(g, x, 2, "g");
  tubeH(g, 4, 11, 7, 12, PVC_DARK); // blue label
  rect(g, 6, 8, 7, 9, "w"); // little tile grid icon
  rect(g, 9, 8, 10, 9, "w");
  rect(g, 6, 11, 7, 11, "q");
  rect(g, 9, 11, 10, 11, "q");
  rect(g, 4, 14, 11, 14, "g");
};

const besi: Draw = (g) => {
  for (const s of [11, 16, 21]) {
    for (let x = 1; x <= 14; x++) {
      for (const k of [0, 1]) {
        const y = s + k - x;
        if (y < 1 || y > 14) continue;
        const rib = (x * 2 + k) % 4 === 0;
        set(g, x, y, k === 0 ? (rib ? "G" : "g") : rib ? "e" : "G");
      }
    }
  }
};

/* ---------- cat: paint ---------- */

const catTembok: Draw = (g) => {
  tubeV(g, 3, 12, 5, 14, ["w", "w", "g"]);
  rect(g, 4, 14, 11, 14, "g");
  set(g, 3, 14, null);
  set(g, 12, 14, null);
  tubeH(g, 2, 13, 3, 4, ["w", "g", "G"]); // lid
  rect(g, 4, 1, 11, 1, "G"); // handle
  set(g, 3, 2, "G");
  set(g, 12, 2, "G");
  tubeH(g, 3, 12, 7, 12, ["t", "t", "T"]); // label
  ellipse(g, 6, 9.5, 2.2, 2, "y"); // paint splash
  set(g, 5, 9, "w");
  ellipse(g, 10, 10, 1.6, 1.6, "f");
  set(g, 8, 11, "l");
};

const catKayu: Draw = (g) => {
  tubeV(g, 3, 12, 6, 14, CH);
  tubeH(g, 2, 13, 5, 6, ["w", "G", "G"]); // rim
  tubeH(g, 3, 12, 10, 13, ["w", "w", "g"]); // label
  rect(g, 5, 11, 7, 12, "r"); // colour swatch
  rect(g, 8, 11, 10, 11, "G");
  rect(g, 8, 12, 9, 12, "g");
  // glossy red drip running over the rim
  rect(g, 4, 4, 9, 5, "r");
  rect(g, 4, 6, 5, 6, "R");
  rect(g, 5, 7, 5, 8, "r");
  rect(g, 8, 6, 8, 7, "r");
  set(g, 5, 4, "f");
  set(g, 6, 4, "f");
  set(g, 5, 9, "R");
};

const kuas: Draw = (g) => {
  tubeV(g, 6, 9, 1, 6, WOOD); // handle
  set(g, 7, 2, "e"); // hanging hole
  set(g, 8, 2, "e");
  set(g, 6, 1, null);
  set(g, 9, 1, null);
  tubeV(g, 4, 11, 7, 9, CH); // ferrule
  rect(g, 4, 8, 11, 8, "G");
  for (let x = 4; x <= 11; x++) rect(g, x, 10, x, 14, x % 2 ? "C" : x < 6 ? "c" : "e"); // bristles
  rect(g, 4, 14, 11, 14, "R"); // paint on the tip
  set(g, 4, 13, "r");
  set(g, 11, 14, null);
};

const roller: Draw = (g) => {
  tubeH(g, 2, 12, 1, 5, ["w", "w", "g"]); // fluffy sleeve
  for (const x of [3, 6, 9, 12]) set(g, x, 5, "W");
  set(g, 5, 2, "g");
  set(g, 9, 3, "g");
  rect(g, 13, 3, 14, 3, "G"); // wire frame
  rect(g, 14, 4, 14, 6, "G");
  for (let i = 0; i < 4; i++) set(g, 13 - i, 7 + i, "G");
  set(g, 9, 10, "G");
  tubeV(g, 7, 9, 10, 14, RAMP.orange); // handle
  set(g, 9, 10, "G");
};

const thinner: Draw = (g) => {
  tubeV(g, 4, 11, 4, 14, CH);
  tubeH(g, 4, 11, 3, 3, ["g", "g", "g"]); // shoulder
  tubeV(g, 9, 10, 1, 2, RAMP.red); // cap
  tubeH(g, 4, 11, 6, 12, PVC_DARK); // label
  // flammable diamond
  set(g, 7, 7, "y");
  rect(g, 6, 8, 8, 8, "y");
  rect(g, 5, 9, 9, 9, "y");
  rect(g, 6, 10, 8, 10, "y");
  set(g, 7, 11, "y");
  set(g, 7, 9, "r");
  set(g, 7, 8, "o");
};

const amplas: Draw = (g) => {
  for (let y = 2; y <= 13; y++)
    for (let x = 2; x <= 13; x++) set(g, x, y, (x * 7 + y * 3) % 5 === 0 ? "C" : (x * 3 + y * 5) % 7 === 0 ? "z" : "c");
  // curled bottom-right corner showing the paper back
  for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) set(g, 13 - j, 9 + i, null);
  for (const [x, y] of [[13, 8], [12, 9], [13, 9], [11, 10], [12, 10], [10, 11], [11, 11], [9, 12], [10, 12], [8, 13], [9, 13]]) set(g, x, y, "W");
  set(g, 12, 9, "V");
  set(g, 11, 10, "V");
  set(g, 10, 11, "V");
};

/* ---------- paku: fasteners ---------- */

const nail = (g: Grid, x0: number, x1: number, y: number) => {
  rect(g, x0, y - 1, x0, y + 2, "g");
  set(g, x0, y - 1, "w");
  tubeH(g, x0 + 1, x1, y, y + 1, ["g", "g", "G"]);
  set(g, x0 + 1, y, "w");
  set(g, x1 + 1, y + 1, "G"); // point
};
const paku: Draw = (g) => {
  nail(g, 1, 11, 2);
  nail(g, 3, 13, 7);
  nail(g, 2, 12, 12);
};

const screw = (g: Grid, x: number, y: number) => {
  tubeH(g, x, x + 4, y, y + 1, RAMP.brass); // head
  set(g, x + 2, y, "a"); // slot
  for (let i = 0; i < 7; i++) {
    const yy = y + 2 + i;
    rect(g, x + 1, yy, x + 3, yy, "Y");
    set(g, x + 1, yy, "y");
    set(g, i % 2 ? x + 3 : x + 1, yy, "a"); // thread
    if (i % 2 === 0) set(g, x + 4, yy, "Y");
  }
  set(g, x + 2, y + 9, "a");
  set(g, x + 2, y + 10, "a");
};
const sekrup: Draw = (g) => {
  screw(g, 1, 1);
  screw(g, 9, 3);
};

const plug = (g: Grid, y: number, ramp: Ramp) => {
  tubeV(g, 2, 3, y - 1, y + 3, ramp); // flange
  tubeH(g, 4, 13, y, y + 2, ramp);
  for (let x = 5; x <= 11; x += 2) {
    set(g, x, y - 1, ramp[0]);
    set(g, x, y + 3, ramp[2]);
  }
  rect(g, 10, y + 1, 13, y + 1, ramp[2]); // split tip
  set(g, 13, y + 1, null);
};
const fischer: Draw = (g) => {
  plug(g, 3, RAMP.gold);
  plug(g, 10, RAMP.red);
};

const baut: Draw = (g) => {
  tubeH(g, 1, 4, 3, 12, CH); // hex head
  rect(g, 1, 6, 4, 6, "G");
  rect(g, 1, 9, 4, 9, "G");
  for (let x = 5; x <= 14; x++) tubeH(g, x, x, 6, 9, x % 2 ? (["g", "G", "G"] as const) : CH); // thread
  tubeH(g, 9, 11, 4, 11, CH); // nut
  rect(g, 9, 6, 11, 6, "G");
  rect(g, 9, 9, 11, 9, "G");
};

const engsel: Draw = (g) => {
  tubeH(g, 1, 6, 3, 12, ["w", "g", "g"]); // left leaf
  tubeH(g, 9, 13, 4, 11, ["g", "G", "G"]); // right leaf, swung away
  tubeV(g, 6, 9, 1, 14, CH); // knuckle
  for (const y of [4, 8, 11]) rect(g, 6, y, 9, y, "G");
  for (const [x, y] of [[3, 5], [3, 10], [11, 6], [11, 9]]) set(g, x, y, "n"); // screw holes
};

const kawat: Draw = (g) => {
  ring(g, 8, 8, 6.6, 2.4, (dx, dy, d) => {
    const lit = dx + dy < -3;
    if (Math.floor(d) % 2) return lit ? "g" : "G";
    return lit ? "G" : "h";
  }, 0.85);
  for (const [x, y] of [[1, 8], [2, 8], [3, 8], [12, 8], [13, 8], [14, 8]]) set(g, x, y, "C"); // tie wire bands
  set(g, 14, 12, "G"); // loose end
  set(g, 14, 13, "G");
  set(g, 13, 14, "G");
};

/* ---------- listrik: electrical ---------- */

const kabel: Draw = (g) => {
  ring(g, 7.5, 7.5, 6.5, 2.6, (dx, dy, d) => {
    const lit = dx + dy < -2;
    if (Math.round(d * 1.5) % 2) return lit ? "f" : "r";
    return lit ? "r" : "R";
  }, 0.95);
  // loose end with bare copper
  rect(g, 11, 12, 12, 12, "r");
  rect(g, 12, 13, 13, 13, "r");
  set(g, 14, 13, "y");
  set(g, 14, 14, "Y");
};

const plate = (g: Grid) => {
  rect(g, 2, 2, 13, 13, "w");
  rect(g, 13, 2, 13, 13, "g");
  rect(g, 2, 13, 13, 13, "g");
  set(g, 2, 2, null);
  set(g, 13, 2, null);
  set(g, 2, 13, null);
  set(g, 13, 13, null);
};

const stopkontak: Draw = (g) => {
  plate(g);
  ellipse(g, 7.5, 7.5, 4.2, 4.2, (x, y) => (x + y < 14 ? "G" : "g"));
  ellipse(g, 7.5, 7.5, 3.4, 3.4, "g");
  set(g, 5, 7, "h");
  set(g, 5, 8, "h");
  set(g, 10, 7, "h");
  set(g, 10, 8, "h");
  set(g, 7, 4, "Y"); // earth clips
  set(g, 8, 4, "Y");
  set(g, 7, 11, "Y");
  set(g, 8, 11, "Y");
};

const saklar: Draw = (g) => {
  plate(g);
  rect(g, 5, 4, 10, 11, "G"); // recess
  rect(g, 5, 4, 10, 4, "g");
  tubeV(g, 6, 9, 4, 7, ["w", "w", "g"]); // rocker, top pressed out
  tubeV(g, 6, 9, 8, 10, ["g", "g", "G"]);
  rect(g, 6, 8, 9, 8, "G");
  set(g, 7, 5, "o"); // indicator
};

const fitting: Draw = (g) => {
  rect(g, 7, 1, 7, 2, "r"); // wires
  rect(g, 8, 1, 8, 2, "B");
  tubeV(g, 5, 10, 3, 4, ["g", "G", "h"]); // cap
  tubeV(g, 4, 11, 5, 12, ["g", "G", "h"]); // body
  for (const y of [6, 8, 10]) rect(g, 4, y, 11, y, "h"); // grip ridges
  set(g, 4, 6, "G");
  set(g, 4, 8, "G");
  set(g, 4, 10, "G");
  tubeV(g, 5, 10, 13, 14, RAMP.brass); // brass sleeve inside the mouth
  rect(g, 5, 14, 10, 14, "a");
};

const lampu: Draw = (g) => {
  ellipse(g, 7.5, 5.5, 5.5, 5, (x, y) => (x + y < 9 ? "w" : x + y > 16 ? "g" : "w"));
  set(g, 5, 3, "y");
  set(g, 4, 4, "y");
  rect(g, 4, 9, 11, 10, "w"); // neck
  rect(g, 11, 9, 11, 10, "g");
  rect(g, 5, 11, 10, 11, "g");
  for (let y = 12; y <= 13; y++) tubeV(g, 6, 9, y, y, y % 2 ? RAMP.brass : (["Y", "a", "a"] as const)); // thread
  rect(g, 7, 14, 8, 14, "G"); // contact
};

const isolasi: Draw = (g) => {
  ring(g, 7.5, 7.5, 6.5, 2.6, (dx, dy, d) => {
    if (d < 3.6) return "z"; // cardboard core
    if (dx + dy < -5 && d > 4.5) return "G";
    return dx + dy > 5 ? "h" : "h";
  });
  set(g, 4, 3, "g");
  // tape tail
  rect(g, 12, 11, 13, 14, "h");
  set(g, 13, 11, "G");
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
  semen,
  pasir,
  bata,
  keramik,
  nat,
  besi,
  "cat-tembok": catTembok,
  "cat-kayu": catKayu,
  kuas,
  roller,
  thinner,
  amplas,
  paku,
  sekrup,
  fischer,
  baut,
  engsel,
  kawat,
  kabel,
  stopkontak,
  saklar,
  fitting,
  lampu,
  isolasi,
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
