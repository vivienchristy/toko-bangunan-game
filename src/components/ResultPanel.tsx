import { motion } from "motion/react";
import { useEffect } from "react";
import { itemSprite } from "../art/items";
import { icon, type IconId } from "../art/tiles";
import { sfx } from "../audio/sfx";
import { REACTION_LABEL } from "../game/labels";
import { itemById } from "../game/state";
import type { LineResult, Scenario, ScoreResult } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { useCountUp } from "../motion/useCountUp";
import { Sprite } from "./Sprite";

const MARK: Record<LineResult["kind"], IconId> = {
  correct: "check",
  "wrong-qty": "bang",
  missing: "cross",
  extra: "cross",
  "forgotten-bonus": "star",
};

function lineItem(l: LineResult): string {
  return l.kind === "missing" ? l.slot.accept[0] : l.itemId;
}

function lineText(l: LineResult): string {
  switch (l.kind) {
    case "correct":
      return `${itemById(l.itemId).name} ×${l.qty}`;
    case "wrong-qty":
      return `${itemById(l.itemId).name} ×${l.qty}, butuhnya ${l.wanted}`;
    case "missing":
      return `Kurang ${l.slot.accept.map((id) => itemById(id).name).join(" / ")} ×${l.slot.qty}`;
    case "extra":
      return `Tidak diminta: ${itemById(l.itemId).name}`;
    case "forgotten-bonus":
      return `Ada yang kelupaan! ${itemById(l.itemId).name}`;
  }
}

type Props = { scenario: Scenario; result: ScoreResult; isLast: boolean; onNext: () => void };

export function ResultPanel({ scenario, result, isLast, onNext }: Props) {
  const points = useCountUp(result.total, 0);
  const missedForgotten = scenario.forgotten.filter(
    (id) => !result.lines.some((l) => l.kind === "forgotten-bonus" && l.itemId === id),
  );

  useEffect(() => {
    const t = setTimeout(() => result.total > 0 && sfx.coin(), DUR.count * 1000);
    return () => clearTimeout(t);
  }, [result]);

  return (
    <motion.section
      className="result-panel"
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      transition={{ duration: DUR.enter, ease: EASE.reveal }}
    >
      <div className={`result-banner hud-font ${result.reaction}`}>{REACTION_LABEL[result.reaction]}</div>

      <ul className="result-lines">
        {result.lines.map((l, i) => (
          <motion.li
            key={i}
            className={l.kind}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: DUR.tap * 2, ease: EASE.reveal, delay: DUR.enter + i * 0.08 }}
          >
            <Sprite sprite={icon(MARK[l.kind])} scale={2} />
            <Sprite sprite={itemSprite(lineItem(l))} scale={2} className={l.kind === "missing" ? "ghost" : ""} />
            <span className="line-text">{lineText(l)}</span>
            <span className="line-pts hud-font">{l.points > 0 ? `+${l.points}` : l.points}</span>
          </motion.li>
        ))}
        {result.timeBonus > 0 && (
          <li className="correct">
            <Sprite sprite={icon("clock")} scale={2} />
            <span />
            <span className="line-text">Bonus cepat</span>
            <span className="line-pts hud-font">+{result.timeBonus}</span>
          </li>
        )}
        {result.hintPenalty > 0 && (
          <li className="extra">
            <Sprite sprite={icon("question")} scale={2} />
            <span />
            <span className="line-text">Minta penjelasan</span>
            <span className="line-pts hud-font">−{result.hintPenalty}</span>
          </li>
        )}
      </ul>

      {missedForgotten.length > 0 && (
        <p className="tip">
          <b>Tips:</b> pelanggan ini biasanya juga butuh {missedForgotten.map((id) => itemById(id).name).join(" dan ")}.
        </p>
      )}

      <div className="result-points hud-font">
        <Sprite sprite={icon("coin")} scale={3} />+{points}
      </div>

      <button className="px-btn primary big" onClick={onNext}>
        {isLast ? "TUTUP TOKO ▸" : "PELANGGAN BERIKUTNYA ▸"}
      </button>
    </motion.section>
  );
}
