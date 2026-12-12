import type { AvatarId } from "../art/customers";

export type CategoryId = "pipa" | "semen" | "cat" | "paku" | "listrik";

export type Item = {
  id: string;
  category: CategoryId;
  name: string;
  hint: string;
};

/** One thing the customer needs. Any item in `accept` counts. */
export type Slot = {
  accept: string[];
  qty: number;
  /** Highest quantity still counted as fully correct. Defaults to `qty`. */
  qtyMax?: number;
};

export type Reaction = "happy" | "okay" | "annoyed";

/**
 * One customer's order, ready to play: built from a ScenarioTemplate
 * (src/game/orders.ts) with the customer, wording and quantities already chosen.
 */
export type Scenario = {
  /** The template it came from. */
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
};

/** A slot in a template: `qty` is a number or the name of one of the template's vars. */
export type TemplateSlot = {
  accept: string[];
  qty: number | string;
  /** Extra quantity still counted as correct (qtyMax = qty + extra). */
  extra?: number;
};

/**
 * A kind of request, as written in src/data/scenarios.json. Each day turns
 * templates into concrete orders: one wording, one customer, numbers drawn from `vars`.
 * In text, {n} becomes a digit and {n.w} a word ("tiga").
 */
export type ScenarioTemplate = {
  id: string;
  category: CategoryId;
  /** Customers who fit this request. Anyone if left out. */
  who?: AvatarId[];
  vars?: Record<string, number[]>;
  requests: string[];
  plain: string;
  slots: TemplateSlot[];
  forgotten: string[];
  happy?: string;
};

/** itemId -> quantity */
export type Basket = Record<string, number>;

export type LineResult =
  | { kind: "correct"; itemId: string; qty: number; points: number }
  | {
      kind: "wrong-qty";
      itemId: string;
      qty: number;
      wanted: number;
      points: number;
    }
  | { kind: "missing"; slot: Slot; points: number }
  | { kind: "extra"; itemId: string; qty: number; points: number }
  | { kind: "forgotten-bonus"; itemId: string; points: number };

export type ScoreResult = {
  lines: LineResult[];
  hintPenalty: number;
  /** Points lost for each bag the customer handed back. */
  retryPenalty?: number;
  timeBonus: number;
  total: number;
  /** Highest total possible without forgotten-item bonuses. */
  max: number;
  reaction: Reaction;
};
