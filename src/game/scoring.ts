import type { Basket, LineResult, Reaction, Scenario, ScoreResult } from "./types";

export const POINTS = {
  slotCorrect: 10,
  slotWrongQty: 5,
  extraItem: -3,
  forgottenBonus: 5,
  hintPenalty: 5,
  /** Each time the customer had to send the bag back. */
  retryPenalty: 5,
  timeBonusMax: 10,
} as const;

/** Full time bonus up to this many seconds, falling to zero at TIME_ZERO_S. */
export const TIME_FULL_S = 20;
export const TIME_ZERO_S = 60;

export function timeBonus(seconds: number): number {
  if (seconds <= TIME_FULL_S) return POINTS.timeBonusMax;
  if (seconds >= TIME_ZERO_S) return 0;
  const left = (TIME_ZERO_S - seconds) / (TIME_ZERO_S - TIME_FULL_S);
  return Math.round(POINTS.timeBonusMax * left);
}

export function scoreOrder(
  scenario: Scenario,
  basket: Basket,
  opts: { seconds: number; usedHint: boolean; wrongTries?: number },
): ScoreResult {
  const remaining: Basket = { ...basket };
  const lines: LineResult[] = [];
  let anyMissing = false;

  for (const slot of scenario.slots) {
    const itemId = slot.accept.find((id) => (remaining[id] ?? 0) > 0);
    if (!itemId) {
      anyMissing = true;
      lines.push({ kind: "missing", slot, points: 0 });
      continue;
    }
    const qty = remaining[itemId];
    delete remaining[itemId];
    const max = slot.qtyMax ?? slot.qty;
    if (qty >= slot.qty && qty <= max) {
      lines.push({ kind: "correct", itemId, qty, points: POINTS.slotCorrect });
    } else {
      lines.push({
        kind: "wrong-qty",
        itemId,
        qty,
        wanted: slot.qty,
        points: POINTS.slotWrongQty,
      });
    }
  }

  for (const [itemId, qty] of Object.entries(remaining)) {
    if (qty <= 0) continue;
    if (scenario.forgotten.includes(itemId)) {
      // A reminder only counts when the order itself is there; otherwise it's neutral, not a bonus.
      if (!anyMissing) {
        lines.push({
          kind: "forgotten-bonus",
          itemId,
          points: POINTS.forgottenBonus,
        });
      }
    } else {
      lines.push({ kind: "extra", itemId, qty, points: POINTS.extraItem });
    }
  }

  const hintPenalty = opts.usedHint ? POINTS.hintPenalty : 0;
  const wrongTries = opts.wrongTries ?? 0;
  const retryPenalty = wrongTries * POINTS.retryPenalty;
  // No time bonus for an order that is missing something: speed shouldn't reward guessing.
  const tBonus = anyMissing ? 0 : timeBonus(opts.seconds);
  const linePoints = lines.reduce((sum, l) => sum + l.points, 0);
  const total = Math.max(0, linePoints + tBonus - hintPenalty - retryPenalty);
  const max = scenario.slots.length * POINTS.slotCorrect + POINTS.timeBonusMax;

  return {
    lines,
    hintPenalty,
    retryPenalty,
    timeBonus: tBonus,
    total,
    max,
    // Someone who had to send the bag back is relieved at best, not delighted.
    reaction: reactionFor(total / max, anyMissing || wrongTries > 0),
  };
}

export function reactionFor(ratio: number, anyMissing: boolean): Reaction {
  if (ratio >= 0.85 && !anyMissing) return "happy";
  if (ratio >= 0.5) return "okay";
  return "annoyed";
}
