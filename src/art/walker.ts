/**
 * The lower half of a customer, for when they walk through the shop: shirt
 * hem, trousers or skirt, shoes. It goes under their bust (customers.ts), so
 * the bust stays the one picture of each person.
 */
import type { AvatarId } from "./customers";
import { cached, createGrid, outline, rect } from "./pixel";

export const WALKER = { w: 22, h: 12 };

const LOOK: Record<
  AvatarId,
  { shirt: string; dark: string; pants: string; skirt?: boolean }
> = {
  darto: { shirt: "c", dark: "C", pants: "G" },
  sri: { shirt: "l", dark: "L", pants: "L", skirt: true },
  joko: { shirt: "o", dark: "O", pants: "n" },
  ani: { shirt: "t", dark: "T", pants: "h", skirt: true },
  budi: { shirt: "B", dark: "n", pants: "G" },
  udin: { shirt: "y", dark: "Y", pants: "n" },
};

/** Two walking steps (`0`, `1`) and standing (`s`). */
export const walkerLegs = cached((key: `${AvatarId}:${"0" | "1" | "s"}`) => {
  const [id, pose] = key.split(":") as [AvatarId, string];
  const l = LOOK[id];
  const g = createGrid(WALKER.w, WALKER.h);
  rect(g, 5, 0, 16, 3, l.shirt);
  rect(g, 13, 0, 16, 3, l.dark);
  const legs =
    pose === "0"
      ? [
          [6, 9, 0],
          [12, 15, 1],
        ]
      : pose === "1"
        ? [
            [6, 9, 1],
            [12, 15, 0],
          ]
        : [
            [7, 10, 0],
            [11, 14, 0],
          ];
  if (l.skirt) rect(g, 5, 4, 16, 7, l.pants);
  for (const [x0, x1, lift] of legs) {
    rect(g, x0, 4, x1, 9 - lift, l.skirt ? "s" : l.pants);
    if (l.skirt) rect(g, x0, 4, x1, 7, l.pants);
    rect(g, x0, 10 - lift, x1, 11 - lift, "k");
  }
  outline(g);
  return g;
});
