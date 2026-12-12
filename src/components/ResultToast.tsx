import { motion } from "motion/react";
import { icon } from "../art/tiles";
import { REACTION_LABEL } from "../game/labels";
import { itemById, type LogEntry } from "../game/state";
import type { ScoreResult } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

/** The one thing worth learning from this order, if anything went wrong or was missed. */
function lesson(entry: LogEntry): string | null {
  const r: ScoreResult | null = entry.result;
  if (!r) return "Kelamaan nunggu, akhirnya pergi.";
  for (const l of r.lines) {
    if (l.kind === "missing") return `Kurang: ${l.slot.accept.map((id) => itemById(id).name).join(" / ")} ×${l.slot.qty}`;
    if (l.kind === "wrong-qty") return `${itemById(l.itemId).name}: butuhnya ${l.wanted}, dikasih ${l.qty}`;
    if (l.kind === "extra") return `Tidak diminta: ${itemById(l.itemId).name}`;
  }
  const missed = entry.order.forgotten.filter(
    (id) => !r.lines.some((l) => l.kind === "forgotten-bonus" && l.itemId === id),
  );
  if (missed.length) return `Tips: biasanya juga butuh ${missed.map((id) => itemById(id).name).join(" / ")}`;
  if (r.lines.some((l) => l.kind === "forgotten-bonus")) return "Yang kelupaan juga diingetin. Mantap!";
  return null;
}

/** A short report on the last finished customer, sliding over the top of the shelf. */
export function ResultToast({ entry }: { entry: LogEntry }) {
  const r = entry.result;
  const tip = lesson(entry);

  return (
    <motion.div
      className={`toast ${r ? r.reaction : "walked"}`}
      role="status"
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -40, opacity: 0 }}
      transition={{ duration: DUR.enter * 0.6, ease: EASE.reveal }}
    >
      <div className="toast-head">
        <span className="toast-name">{entry.order.customer}</span>
        <span className="toast-label hud-font">{r ? REACTION_LABEL[r.reaction] : "Pergi!"}</span>
        <span className="toast-pts hud-font">
          <Sprite sprite={icon("coin")} scale={1} />+{r?.total ?? 0}
        </span>
      </div>
      {tip && <p className="toast-tip">{tip}</p>}
    </motion.div>
  );
}
