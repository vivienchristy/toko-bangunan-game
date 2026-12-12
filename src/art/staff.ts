/**
 * The shop's staff, standing in front of the gate before opening. Small
 * full-body sprites (16×28), one sheet per person with eight frames:
 * 0 = facing us, 1 and 2 = walking away from us, 3 and 4 = walking to the
 * right (flip for left), 5 and 6 = walking towards us, 7 = back turned.
 */
import {
  cached,
  createGrid,
  ellipse,
  outline,
  rect,
  set,
  type Grid,
} from "./pixel";

export type StaffId = "owner" | "boy" | "girl";
export const STAFF_IDS: StaffId[] = ["owner", "boy", "girl"];

type Look = {
  skin: string;
  hair: string;
  shirt: string;
  shirtDark: string;
  pants: string;
  long?: boolean;
  glasses?: boolean;
  cap?: string;
};

const LOOKS: Record<StaffId, Look> = {
  owner: {
    skin: "s",
    hair: "H",
    shirt: "w",
    shirtDark: "g",
    pants: "G",
    glasses: true,
  },
  boy: {
    skin: "d",
    hair: "h",
    shirt: "o",
    shirtDark: "O",
    pants: "n",
    cap: "r",
  },
  girl: {
    skin: "s",
    hair: "h",
    shirt: "t",
    shirtDark: "T",
    pants: "n",
    long: true,
  },
};

const FW = 16;
const FH = 28;

/** Front or back view. Pose 0 stands; 1 and 2 are the two walking steps. */
function frame(look: Look, back: boolean, pose: 0 | 1 | 2): Grid {
  const g = createGrid(FW, FH);
  const f = pose;
  // Legs (two walk poses: apart, together) and shoes.
  const legs =
    f === 1
      ? [
          [4, 6],
          [9, 11],
        ]
      : [
          [5, 7],
          [8, 10],
        ];
  for (const [x0, x1] of legs) {
    rect(g, x0, 20, x1, 24, look.pants);
    rect(g, x0, 25, x1, 26, "k");
  }
  if (f === 2) {
    rect(g, 5, 20, 7, 23, look.pants);
    rect(g, 5, 24, 7, 25, "k");
  }
  // Body and arms.
  rect(g, 4, 11, 11, 20, look.shirt);
  rect(g, 4, 19, 11, 20, look.shirtDark);
  rect(g, 3, 12, 3, 18, look.shirt);
  rect(g, 12, 12, 12, 18, look.shirt);
  set(g, 3, 19, look.skin);
  set(g, 12, 19, look.skin);
  // Head.
  rect(g, 7, 9, 8, 10, look.skin);
  ellipse(g, 7.5, 5.5, 4, 4.5, look.skin);
  rect(g, 4, 1, 11, 3, look.hair);
  if (back) {
    // From behind: all hair.
    ellipse(g, 7.5, 5, 4, 4.3, look.hair);
    if (look.long) rect(g, 4, 6, 11, 12, look.hair);
  } else {
    set(g, 3, 4, look.hair);
    set(g, 12, 4, look.hair);
    if (look.long) {
      rect(g, 3, 4, 3, 11, look.hair);
      rect(g, 12, 4, 12, 11, look.hair);
    }
    set(g, 6, 6, "k");
    set(g, 9, 6, "k");
    set(g, 7, 8, "p");
    set(g, 8, 8, "p");
    if (look.glasses) {
      rect(g, 5, 5, 7, 5, "k");
      rect(g, 8, 5, 10, 5, "k");
    }
    // Shop name tag on the chest.
    rect(g, 9, 13, 10, 14, "y");
  }
  if (look.cap) {
    rect(g, 4, 0, 11, 2, look.cap);
    if (!back) rect(g, 3, 3, 12, 3, look.cap);
  }
  outline(g);
  return g;
}

/** Side view, facing right. `step` swaps the legs. */
function side(look: Look, step: boolean): Grid {
  const g = createGrid(FW, FH);
  const legs = step
    ? [
        [4, 6, 0],
        [9, 11, 0],
      ]
    : [
        [6, 8, 0],
        [7, 9, 1],
      ];
  for (const [x0, x1, lift] of legs) {
    rect(g, x0, 20, x1, 24 - lift, look.pants);
    rect(g, x0, 25 - lift, x1 + 1, 26 - lift, "k");
  }
  rect(g, 5, 11, 10, 20, look.shirt);
  rect(g, 5, 19, 10, 20, look.shirtDark);
  // Arm swinging along the body.
  rect(g, step ? 9 : 7, 12, step ? 10 : 8, 18, look.shirtDark);
  set(g, step ? 10 : 8, 19, look.skin);
  rect(g, 7, 9, 8, 10, look.skin);
  ellipse(g, 7.5, 5.5, 4, 4.5, look.skin);
  // Hair over the top and the back of the head (left side).
  rect(g, 4, 1, 11, 3, look.hair);
  rect(g, 3, 3, 6, 7, look.hair);
  if (look.long) rect(g, 3, 4, 6, 12, look.hair);
  set(g, 10, 6, "k");
  set(g, 12, 7, look.skin);
  if (look.glasses) rect(g, 9, 5, 11, 5, "k");
  if (look.cap) {
    rect(g, 4, 0, 11, 2, look.cap);
    rect(g, 10, 3, 13, 3, look.cap);
  }
  outline(g);
  return g;
}

export const STAFF_FRAMES = 8;
const FRAMES = [
  (l: Look) => frame(l, false, 0),
  (l: Look) => frame(l, true, 1),
  (l: Look) => frame(l, true, 2),
  (l: Look) => side(l, false),
  (l: Look) => side(l, true),
  (l: Look) => frame(l, false, 1),
  (l: Look) => frame(l, false, 2),
  (l: Look) => frame(l, true, 0),
];

/** An 8-frame sheet (128×28) for one person. */
export const staffSheet = cached((id: StaffId) => {
  const sheet = createGrid(FW * STAFF_FRAMES, FH);
  FRAMES.forEach((draw, f) => {
    const g = draw(LOOKS[id]);
    for (let y = 0; y < FH; y++)
      for (let x = 0; x < FW; x++)
        sheet.px[y * sheet.w + f * FW + x] = g.px[y * FW + x];
  });
  return sheet;
});

export const STAFF_SIZE = { w: FW, h: FH };
