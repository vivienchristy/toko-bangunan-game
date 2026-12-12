import { motion } from "motion/react";
import { avatarSprite } from "../art/customers";
import { icon } from "../art/tiles";
import { REACTION_LABEL } from "../game/labels";
import { expressionOf, LOW_PATIENCE } from "../game/mood";
import { BEAT_MS, isWaiting, patienceLeft, type Customer } from "../game/state";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

function PatienceBar({ value }: { value: number }) {
  const level = value > 0.5 ? "ok" : value > LOW_PATIENCE ? "mid" : "low";
  return (
    <div
      className={`patience ${level}`}
      aria-label={`Kesabaran ${Math.round(value * 100)}%`}
    >
      <div className="patience-fill" style={{ width: `${value * 100}%` }} />
    </div>
  );
}

/** What floats over a customer who is done: their points, or that they walked out. */
function DoneTag({ c, clock }: { c: Customer; clock: number }) {
  if (c.result !== null && clock - c.doneAt! < BEAT_MS) {
    return (
      <p className="dots done-tag">
        <span>.</span>
        <span>.</span>
        <span>.</span>
      </p>
    );
  }
  return (
    <motion.div
      className={`done-tag hud-font ${c.result ? c.result.reaction : "walked"}`}
      initial={{ y: 10, opacity: 0, scale: 0.6 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ duration: DUR.tap * 2, ease: EASE.snap }}
    >
      {c.result ? (
        <>
          <span>{REACTION_LABEL[c.result.reaction]}</span>
          <span className="done-pts">
            <Sprite sprite={icon("coin")} scale={1} />+{c.result.total}
          </span>
        </>
      ) : (
        <span>Pergi!</span>
      )}
    </motion.div>
  );
}

type SlotProps = {
  c: Customer;
  active: boolean;
  clock: number;
  locked: boolean;
  onSelect: (uid: number) => void;
};

/** One customer at the till: patience (or their result) above, face, name tag. Tap to serve them. */
export function CustomerSlot({
  c,
  active,
  clock,
  locked,
  onSelect,
}: SlotProps) {
  const waiting = isWaiting(c);
  const expr = expressionOf(c, clock);
  return (
    <motion.button
      layout
      className={`customer-slot ${active ? "active" : ""} ${waiting ? "" : "done"}`}
      disabled={!waiting || locked}
      onClick={() => onSelect(c.uid)}
      aria-label={`Layani ${c.order.customer}`}
      aria-pressed={active}
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      transition={{ duration: DUR.enter, ease: EASE.reveal }}
    >
      <div className="slot-top">
        {waiting ? (
          <PatienceBar value={patienceLeft(c, clock)} />
        ) : (
          <DoneTag c={c} clock={clock} />
        )}
      </div>
      <motion.div
        key={expr}
        className="slot-face"
        animate={
          !waiting && expr !== "okay" ? { y: [0, -14, 0, -5, 0] } : { y: 0 }
        }
        transition={{ duration: 0.5, ease: EASE.reveal }}
      >
        <div className={waiting ? "bob" : ""}>
          <Sprite
            sprite={avatarSprite(c.order.avatar, expr)}
            scale={3}
            alt={c.order.customer}
          />
        </div>
      </motion.div>
      <span className="slot-name hud-font">{c.order.customer}</span>
    </motion.button>
  );
}
