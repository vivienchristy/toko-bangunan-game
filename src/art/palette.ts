/**
 * The one pixel palette. Every sprite uses these single-letter keys.
 * Add a colour here (and to docs/style-guide.md) before using it.
 */
export const PALETTE: Record<string, string> = {
  // ink + neutrals
  k: "#2b1d1a", // outline
  w: "#f7f3ea", // white
  g: "#c3bdb4", // light grey
  G: "#77706a", // dark grey
  // PVC pipe blue
  q: "#bfe3f7",
  b: "#6fb3e0",
  B: "#3d7fb8",
  n: "#1f3f63", // pipe inside / navy
  // warm accents
  u: "#f5a560",
  o: "#e8762b", // brand orange
  O: "#b4521c",
  y: "#f2c94c",
  Y: "#c99a2e",
  a: "#8a6418", // dark brass
  f: "#f08070",
  r: "#d9483b",
  R: "#9e2f27",
  p: "#e07a72", // cheeks, tongue
  // skin
  s: "#f2c6a0",
  S: "#d49a72",
  d: "#c98a5e",
  D: "#9e6440",
  // hair
  h: "#2a2220",
  H: "#a8a29a",
  // wood
  z: "#dcae74",
  c: "#c08a55",
  C: "#8a5a33",
  e: "#5e3b22",
  // clothes
  l: "#8e6cc0",
  L: "#634a8c",
  t: "#2f9e8f",
  T: "#1f6e64",
  m: "#3c9a5f",
  M: "#2a6e44",
  // wall
  W: "#efe3cc",
  V: "#dccbad",
  // sand (pairs with z and c for a sand ramp)
  x: "#efd9a6",
  // ruko shopfront
  A: "#f1c27d", // painted wall yellow
  E: "#d9a35e", // yellow in shade
  I: "#7d8fd8", // periwinkle wall blue
  i: "#5c6db8", // blue in shade
  j: "#b9c6f2", // pastel blue
  J: "#34445a", // window glass
  K: "#3d302b", // shop interior shadow
  N: "#c9ad5b", // folding gate brass
  P: "#8a7433", // gate fold shadow
  Q: "#a8d8a0", // pastel green / leaf highlight
  U: "#dedad2", // pavement
  v: "#b8b2a8", // pavement joints
  X: "#a6e03a", // wheelbarrow lime
  Z: "#2f62c9", // water tank blue
};

export const RAMP = {
  pvc: ["q", "b", "B"],
  brass: ["y", "Y", "a"],
  chrome: ["w", "g", "G"],
  red: ["f", "r", "R"],
  orange: ["u", "o", "O"],
  gold: ["y", "y", "Y"],
  sand: ["x", "z", "c"],
  tank: ["j", "Z", "n"],
  lime: ["X", "X", "m"],
} as const;
