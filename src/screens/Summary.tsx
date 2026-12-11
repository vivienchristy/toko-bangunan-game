import { motion } from "motion/react";
import { avatarSprite } from "../art/customers";
import { icon, tileBg } from "../art/tiles";
import { Sprite } from "../components/Sprite";
import { REACTION_LABEL } from "../game/labels";
import type { Scenario, ScoreResult } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { useCountUp } from "../motion/useCountUp";

type Props = {
  scenarios: Scenario[];
  results: ScoreResult[];
  day: number;
  bestScore: number;
  newBest: boolean;
  onRestart: () => void;
  onMenu: () => void;
};

export function Summary({ scenarios, results, day, bestScore, newBest, onRestart, onMenu }: Props) {
  const total = results.reduce((s, r) => s + r.total, 0);
  const shown = useCountUp(total, 0);
  const happy = results.filter((r) => r.reaction === "happy").length;
  const stars = happy >= results.length - 1 ? 3 : happy >= results.length / 2 ? 2 : happy > 0 ? 1 : 0;

  return (
    <section className="summary" style={tileBg("wall")}>
      <motion.div
        className="shutter"
        style={tileBg("shutter")}
        initial={{ height: 0 }}
        animate={{ height: 150 }}
        transition={{ duration: DUR.enter * 2, ease: EASE.organic }}
      >
        <div className="closed-sign hud-font">
          TOKO TUTUP
          <span className="closed-day">HARI {day}</span>
        </div>
      </motion.div>

      <div className="summary-card">
        <div className="stars hud-font" aria-label={`${stars} dari 3 bintang`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i < stars ? "on" : ""}>
              ★
            </span>
          ))}
        </div>
        <div className="summary-total hud-font">
          <Sprite sprite={icon("coin")} scale={3} />
          {shown}
        </div>
        {newBest ? (
          <motion.div
            className="new-best hud-font"
            initial={{ scale: 0, rotate: -8 }}
            animate={{ scale: 1, rotate: -3 }}
            transition={{ duration: DUR.enter, ease: EASE.snap, delay: DUR.count }}
          >
            REKOR BARU!
          </motion.div>
        ) : (
          <p className="best-line hud-font">REKOR: {bestScore}</p>
        )}
        <p>
          {happy} dari {results.length} pelanggan pulang senang.
        </p>

        <ul className="summary-list">
          {results.map((r, i) => (
            <motion.li
              key={i}
              className={r.reaction}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DUR.tap * 2, ease: EASE.reveal, delay: DUR.enter * 2 + i * 0.08 }}
            >
              <span className="face-crop">
                <Sprite sprite={avatarSprite(scenarios[i].avatar, r.reaction)} scale={2} />
              </span>
              <span className="summary-name">{scenarios[i].customer}</span>
              <span className="summary-reaction hud-font">{REACTION_LABEL[r.reaction]}</span>
              <span className="summary-pts hud-font">{r.total}</span>
            </motion.li>
          ))}
        </ul>

        <div className="summary-actions">
          <button className="px-btn primary big" onClick={onRestart}>
            ▸ MAIN LAGI
          </button>
          <button className="px-btn big" onClick={onMenu}>
            KE MENU
          </button>
        </div>
      </div>
    </section>
  );
}
