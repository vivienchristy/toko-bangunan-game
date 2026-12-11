import { AnimatePresence, motion } from "motion/react";
import { avatarSprite } from "../art/customers";
import { tileBg } from "../art/tiles";
import type { Reaction, Scenario } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

type Props = {
  scenario: Scenario;
  reaction: Reaction | null;
  pending: boolean;
  usedHint: boolean;
  onHint: () => void;
};

/** "Pak Darto" -> "Pak", so the hint button can say "Maksudnya gimana, Pak?" */
const honorific = (name: string) => name.split(" ")[0];

export function Scene({ scenario, reaction, pending, usedHint, onHint }: Props) {
  const expression = reaction ?? "okay";

  return (
    <div className="scene" style={tileBg("wall")}>
      <div className="sign hud-font" style={tileBg("plank", 2)}>
        TOKO BANGUNAN
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={scenario.id}
          className="customer"
          initial={{ x: -180 }}
          animate={{ x: 0 }}
          exit={{ x: -180 }}
          transition={{ duration: DUR.enter, ease: EASE.reveal }}
        >
          <motion.div
            key={expression}
            animate={reaction ? { y: [0, -18, 0, -6, 0] } : { y: 0 }}
            transition={{ duration: 0.5, ease: EASE.reveal }}
          >
            <div className="bob">
              <Sprite sprite={avatarSprite(scenario.avatar, expression)} scale={4} alt={scenario.customer} />
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      <div className="counter" style={tileBg("counter")} />

      <AnimatePresence mode="wait">
        <motion.div
          key={scenario.id}
          className="bubble"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: DUR.tap * 2, ease: EASE.snap, delay: DUR.enter * 0.6 }}
        >
          <span className="bubble-name hud-font">{scenario.customer}</span>
          {pending ? (
            <p className="dots">
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </p>
          ) : reaction ? (
            <p>“{scenario.lines[reaction]}”</p>
          ) : (
            <>
              <p>“{scenario.request}”</p>
              {usedHint ? (
                <p className="plain">“{scenario.plainRequest}”</p>
              ) : (
                <button className="px-btn tiny hint-btn" onClick={onHint}>
                  ? Maksudnya gimana, {honorific(scenario.customer)}?
                </button>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
