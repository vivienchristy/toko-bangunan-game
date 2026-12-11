/**
 * Customer busts, 32×32, built from parts: back layer, body, head, front
 * hair/headwear, face, accessories. Expressions change only brows, eyes and
 * mouth (plus cheeks / anger mark), so every customer reads the same way.
 */
import type { Reaction } from "../game/types";
import { cached, createGrid, ellipse, outline, rect, set, type Grid } from "./pixel";

type Skin = { base: string; shade: string };
const LIGHT: Skin = { base: "s", shade: "S" };
const TAN: Skin = { base: "d", shade: "D" };

export type AvatarId = "darto" | "sri" | "joko" | "ani" | "budi" | "udin";

type Avatar = {
  skin: Skin;
  brow: string;
  /** "hijab" swaps the round head + ears for a face oval framed by cloth. */
  face?: "head" | "hijab";
  back?: (g: Grid) => void;
  body: (g: Grid) => void;
  front?: (g: Grid) => void;
  extra?: (g: Grid) => void;
};

/** Shoulders: a wide ellipse clipped by the bottom of the canvas. */
function shoulders(g: Grid, mid: string, dark: string, pattern?: (x: number, y: number) => string | undefined) {
  ellipse(g, 16, 33, 13.5, 10, (x, y) => pattern?.(x, y) ?? (x >= 23 ? dark : mid));
}

function neck(g: Grid, skin: Skin) {
  rect(g, 13, 19, 18, 23, skin.shade);
}

function head(g: Grid, skin: Skin) {
  ellipse(g, 16, 12.5, 7, 8.5, (x) => (x >= 20 ? skin.shade : skin.base));
  rect(g, 8, 11, 8, 13, skin.base);
  rect(g, 23, 11, 23, 13, skin.shade);
}

const AVATARS: Record<AvatarId, Avatar> = {
  // Older man: grey hair, black peci, grey moustache, batik shirt.
  darto: {
    skin: TAN,
    brow: "H",
    body: (g) =>
      shoulders(g, "c", "C", (x, y) => ((x + y) % 4 === 0 && x % 2 === 0 ? "e" : undefined)),
    front: (g) => {
      rect(g, 9, 2, 22, 6, "h");
      rect(g, 10, 3, 21, 3, "G");
      rect(g, 8, 7, 9, 11, "H");
      rect(g, 22, 7, 23, 11, "H");
    },
    extra: (g) => rect(g, 13, 15, 18, 15, "H"),
  },
  // Woman in a purple hijab.
  sri: {
    skin: LIGHT,
    brow: "h",
    face: "hijab",
    back: (g) => ellipse(g, 16, 13, 10, 11, (x) => (x >= 22 ? "L" : "l")),
    body: (g) => shoulders(g, "l", "L"),
    extra: (g) => {
      set(g, 21, 21, "y");
      set(g, 22, 21, "Y");
    },
  },
  // Young tukang: yellow safety helmet, orange shirt with a reflective stripe.
  joko: {
    skin: TAN,
    brow: "h",
    body: (g) =>
      shoulders(g, "o", "O", (_x, y) => (y === 27 ? "w" : y === 28 ? "g" : undefined)),
    front: (g) => {
      rect(g, 8, 9, 9, 12, "h");
      rect(g, 22, 9, 23, 12, "h");
      ellipse(g, 16, 8.5, 9.5, 7, (x, y) => {
        if (y > 7) return undefined;
        if ((x === 12 && y === 3) || (x === 11 && y === 4) || (x === 13 && y === 2)) return "w";
        return x >= 21 ? "Y" : "y";
      });
      rect(g, 6, 8, 25, 8, "Y");
      rect(g, 7, 9, 24, 9, "a");
    },
  },
  // Woman with a hair bun and teal blouse.
  ani: {
    skin: LIGHT,
    brow: "h",
    back: (g) => {
      rect(g, 8, 8, 23, 17, "h");
      ellipse(g, 16, 4, 3.5, 2.5, "h");
    },
    body: (g) => {
      shoulders(g, "t", "T");
      rect(g, 13, 23, 14, 23, "w");
      rect(g, 17, 23, 18, 23, "w");
    },
    front: (g) => {
      ellipse(g, 16, 9, 7.5, 5.5, (_x, y) => (y <= 8 ? "h" : undefined));
      rect(g, 9, 9, 10, 9, "h");
      rect(g, 21, 9, 22, 9, "h");
      set(g, 13, 5, "G");
      set(g, 14, 5, "G");
    },
    extra: (g) => {
      set(g, 8, 14, "y");
      set(g, 23, 14, "y");
    },
  },
  // Balding man with glasses and a blue shirt.
  budi: {
    skin: LIGHT,
    brow: "H",
    body: (g) => {
      shoulders(g, "B", "n");
      for (const [x, y] of [[13, 22], [14, 23], [18, 22], [17, 23], [13, 23], [18, 23]]) set(g, x, y, "w");
      rect(g, 20, 27, 22, 27, "n");
    },
    front: (g) => {
      rect(g, 8, 8, 10, 12, "H");
      rect(g, 21, 8, 23, 12, "H");
      rect(g, 14, 4, 17, 4, "H");
    },
    extra: (g) => {
      // glasses: frames, then lenses; eyes are drawn on top later
      rect(g, 11, 11, 14, 14, "k");
      rect(g, 17, 11, 20, 14, "k");
      rect(g, 12, 12, 13, 13, "q");
      rect(g, 18, 12, 19, 13, "q");
      rect(g, 15, 12, 16, 12, "k");
    },
  },
  // Labourer: red cap, white singlet, towel on the shoulder.
  udin: {
    skin: TAN,
    brow: "h",
    body: (g) => {
      shoulders(g, "d", "D");
      rect(g, 10, 25, 21, 31, "w");
      rect(g, 19, 25, 21, 31, "g");
      rect(g, 10, 21, 12, 24, "w");
      rect(g, 19, 21, 21, 24, "w");
      rect(g, 22, 23, 27, 26, "y");
      rect(g, 22, 25, 27, 25, "Y");
      rect(g, 24, 23, 24, 26, "o");
    },
    front: (g) => {
      rect(g, 8, 9, 9, 11, "h");
      rect(g, 22, 9, 23, 11, "h");
      ellipse(g, 16, 7, 8.5, 4.5, (x, y) => (y > 7 ? undefined : x >= 21 ? "R" : x <= 11 ? "f" : "r"));
      rect(g, 8, 7, 24, 8, "R");
      set(g, 16, 5, "w");
    },
  },
};

function face(g: Grid, a: Avatar, expr: Reaction) {
  const { brow } = a;
  // brows
  if (expr === "happy") {
    rect(g, 12, 9, 13, 9, brow);
    rect(g, 18, 9, 19, 9, brow);
  } else if (expr === "okay") {
    rect(g, 12, 10, 13, 10, brow);
    rect(g, 18, 10, 19, 10, brow);
  } else {
    set(g, 12, 9, brow);
    set(g, 13, 10, brow);
    set(g, 19, 9, brow);
    set(g, 18, 10, brow);
  }
  // eyes
  if (expr === "happy") {
    for (const [x, y] of [[12, 13], [13, 12], [14, 13], [17, 13], [18, 12], [19, 13]]) set(g, x, y, "k");
  } else {
    rect(g, 13, 12, 13, 13, "k");
    rect(g, 18, 12, 18, 13, "k");
  }
  // nose
  set(g, 16, 14, a.skin.shade);
  // mouth
  if (expr === "happy") {
    rect(g, 14, 16, 17, 16, "k");
    set(g, 14, 17, "k");
    rect(g, 15, 17, 16, 17, "p");
    set(g, 17, 17, "k");
    rect(g, 15, 18, 16, 18, "k");
    set(g, 11, 15, "p");
    set(g, 20, 15, "p");
  } else if (expr === "okay") {
    rect(g, 14, 17, 17, 17, "e");
  } else {
    rect(g, 15, 17, 16, 17, "k");
    set(g, 14, 18, "k");
    set(g, 17, 18, "k");
  }
}

function angerMark(g: Grid) {
  for (const [x, y] of [[25, 4], [27, 4], [26, 5], [25, 6], [27, 6]]) set(g, x, y, "r");
}

export const AVATAR_IDS = Object.keys(AVATARS) as AvatarId[];

export const customerSprite = cached((key: `${AvatarId}:${Reaction}`) => {
  const [id, expr] = key.split(":") as [AvatarId, Reaction];
  const a = AVATARS[id];
  const g = createGrid(32, 32);
  a.back?.(g);
  a.body(g);
  if (a.face === "hijab") {
    ellipse(g, 16, 13.5, 6, 7, (x) => (x >= 20 ? a.skin.shade : a.skin.base));
  } else {
    neck(g, a.skin);
    head(g, a.skin);
  }
  a.front?.(g);
  a.extra?.(g);
  face(g, a, expr);
  if (expr === "annoyed") angerMark(g);
  outline(g);
  return g;
});

export const avatarSprite = (id: AvatarId, expr: Reaction) => customerSprite(`${id}:${expr}`);
