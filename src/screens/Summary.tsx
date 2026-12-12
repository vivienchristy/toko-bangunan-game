import { motion } from "motion/react";
import { avatarSprite } from "../art/customers";
import { icon, tileBg } from "../art/tiles";
import { Sprite } from "../components/Sprite";
import { REACTION_LABEL } from "../game/labels";
import type { LogEntry } from "../game/state";
import { DUR, EASE } from "../motion/tokens";
import { useCountUp } from "../motion/useCountUp";

type Props = {
  /** Everyone who came today, in order; result null = walked out. */
  log: LogEntry[];
  day: number;
  bestScore: number;
  newBest: boolean;
  onRestart: () => void;
  onMenu: () => void;
  desktop: boolean;
};

export function Summary({
  log,
  day,
  bestScore,
  newBest,
  onRestart,
  onMenu,
  desktop,
}: Props) {
  const total = log.reduce((s, e) => s + (e.result?.total ?? 0), 0);
  const shown = useCountUp(total, 0);
  const happy = log.filter((e) => e.result?.reaction === "happy").length;
  const walked = log.filter((e) => e.result === null).length;
  const ratio = log.length ? happy / log.length : 0;
  const stars =
    ratio >= 0.75 && walked <= 1 ? 3 : ratio >= 0.5 ? 2 : happy > 0 ? 1 : 0;
  const tally = [
    { key: "happy", label: "Senang", n: happy },
    {
      key: "okay",
      label: "Lumayan",
      n: log.filter((e) => e.result?.reaction === "okay").length,
    },
    {
      key: "annoyed",
      label: "Kesal",
      n: log.filter((e) => e.result?.reaction === "annoyed").length,
    },
    { key: "walked", label: "Pergi", n: walked },
  ];

  return (
    <section
      className={`summary ${desktop ? "desktop" : ""}`}
      style={tileBg("wall")}
    >
      <motion.div
        className="shutter"
        style={tileBg("shutter")}
        initial={{ height: 0 }}
        animate={{ height: desktop ? 120 : 150 }}
        transition={{ duration: DUR.enter * 2, ease: EASE.organic }}
      >
        <div className="closed-sign hud-font">
          TOKO TUTUP
          <span className="closed-day">HARI {day}</span>
        </div>
      </motion.div>

      <div className="summary-card">
        <div className="summary-stats">
          <div
            className="stars hud-font"
            aria-label={`${stars} dari 3 bintang`}
          >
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
              transition={{
                duration: DUR.enter,
                ease: EASE.snap,
                delay: DUR.count,
              }}
            >
              REKOR BARU!
            </motion.div>
          ) : (
            <p className="best-line hud-font">REKOR: {bestScore}</p>
          )}
          <p>
            {happy} dari {log.length} pelanggan pulang senang.
            {walked > 0 && ` ${walked} pergi karena kelamaan nunggu.`}
          </p>
          {desktop && (
            <div className="tally">
              {tally.map((t) => (
                <div key={t.key} className={`tally-item ${t.key}`}>
                  <span className="tally-n hud-font">{t.n}</span>
                  <span className="tally-label">{t.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <ul className="summary-list">
          {log.map((e, i) => {
            const reaction = e.result?.reaction ?? "annoyed";
            return (
              <motion.li
                key={i}
                className={e.result ? reaction : "walked"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: DUR.tap * 2,
                  ease: EASE.reveal,
                  delay: DUR.enter * 2 + Math.min(i, 12) * 0.06,
                }}
              >
                <span className="face-crop">
                  <Sprite
                    sprite={avatarSprite(e.order.avatar, reaction)}
                    scale={2}
                  />
                </span>
                <span className="summary-name">{e.order.customer}</span>
                <span className="summary-reaction hud-font">
                  {e.result ? REACTION_LABEL[reaction] : "Pergi"}
                </span>
                <span className="summary-pts hud-font">
                  {e.result?.total ?? 0}
                </span>
              </motion.li>
            );
          })}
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
