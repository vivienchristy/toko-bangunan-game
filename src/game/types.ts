import type { AvatarId } from "../art/customers";

export type Item = {
  id: string;
  name: string;
  hint: string;
  verified: boolean;
};

/** One thing the customer needs. Any item in `accept` counts. */
export type Slot = {
  accept: string[];
  qty: number;
  /** Highest quantity still counted as fully correct. Defaults to `qty`. */
  qtyMax?: number;
};

export type Reaction = "happy" | "okay" | "annoyed";

export type Scenario = {
  id: string;
  customer: string;
  /** Sprite id in src/art/customers.ts */
  avatar: AvatarId;
  request: string;
  /** What the customer says after the player taps the hint button. */
  plainRequest: string;
  slots: Slot[];
  /** Add-ons the customer forgot to ask for. Each one in the basket earns a bonus. */
  forgotten: string[];
  lines: Record<Reaction, string>;
  verified: boolean;
};

/** itemId -> quantity */
export type Basket = Record<string, number>;

export type LineResult =
  | { kind: "correct"; itemId: string; qty: number; points: number }
  | { kind: "wrong-qty"; itemId: string; qty: number; wanted: number; points: number }
  | { kind: "missing"; slot: Slot; points: number }
  | { kind: "extra"; itemId: string; qty: number; points: number }
  | { kind: "forgotten-bonus"; itemId: string; points: number };

export type ScoreResult = {
  lines: LineResult[];
  hintPenalty: number;
  timeBonus: number;
  total: number;
  /** Highest total possible without forgotten-item bonuses. */
  max: number;
  reaction: Reaction;
};
