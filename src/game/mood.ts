import { BEAT_MS, isWaiting, patienceLeft, type Customer } from "./state";
import type { Reaction } from "./types";

/** Below this much patience left, the customer looks annoyed and the bar turns red. */
export const LOW_PATIENCE = 0.3;
/** How long a customer frowns after handing a wrong bag back. */
export const COMPLAINT_FACE_MS = 2500;

/** The face a customer shows right now. */
export function expressionOf(c: Customer, clock: number): Reaction {
  if (!isWaiting(c)) {
    if (c.result === null) return "annoyed";
    return clock - c.doneAt! < BEAT_MS ? "okay" : c.result!.reaction;
  }
  // Cross for a moment right after handing the bag back.
  if (c.complaint && clock - c.complaint.at < COMPLAINT_FACE_MS) return "annoyed";
  return patienceLeft(c, clock) < LOW_PATIENCE ? "annoyed" : "okay";
}
