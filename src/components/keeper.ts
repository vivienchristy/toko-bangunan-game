import type { ZoneId } from "../art/interior";
import type { Pt } from "../art/shopMap";

export type Dir = "up" | "down" | "left" | "right";

/** The shopkeeper (you): where they're headed, and the leg of the walk they're on. */
export type Keeper = {
  /** The zone they're at, or walking to. None when you've walked them somewhere in between. */
  at: ZoneId | null;
  /** Where this leg of the walk ends, in art pixels of the current scene. */
  pos: Pt;
  dir: Dir;
  moving: boolean;
  /** How long this leg takes. */
  segMs: number;
};

/** One step in each direction. */
export const STEP: Record<Dir, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const dirOf = (from: Pt, to: Pt): Dir =>
  to.x !== from.x
    ? to.x > from.x
      ? "right"
      : "left"
    : to.y > from.y
      ? "down"
      : "up";

/** Sprite-sheet class for the keeper: a walk cycle, or standing facing a way. */
export const keeperClass = (k: Keeper) =>
  k.moving ? `walk-${k.dir}` : `face-${k.dir}`;
