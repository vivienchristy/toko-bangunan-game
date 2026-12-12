import { BEAT_MS, isWaiting, patienceLeft, type Customer } from "./state";
import type { Reaction } from "./types";

/** Below this much patience left, the customer looks annoyed and the bar turns red. */
export const LOW_PATIENCE = 0.3;

/** The face a customer shows right now. */
export function expressionOf(c: Customer, clock: number): Reaction {
  if (!isWaiting(c)) {
    if (c.result === null) return "annoyed";
    return clock - c.doneAt! < BEAT_MS ? "okay" : c.result!.reaction;
  }
  return patienceLeft(c, clock) < LOW_PATIENCE ? "annoyed" : "okay";
}
