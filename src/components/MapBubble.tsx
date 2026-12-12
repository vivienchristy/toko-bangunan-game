import { motion } from "motion/react";
import type { Customer } from "../game/state";
import { DUR, EASE } from "../motion/tokens";

type Props = {
  customer: Customer;
  /** Where the customer's head is, in CSS px inside the map. */
  x: number;
  y: number;
  /** The map's width in CSS px, to keep the bubble inside it. */
  stageW: number;
  /** Changes whenever the bubble should pop again (e.g. the shopkeeper walked up). */
  popKey: string;
  onHint: () => void;
};

const MAX_W = 360;
const EDGE = 8;

/** "Pak Darto" -> "Pak", so the hint button can say "Maksudnya gimana, Pak?" */
const honorific = (name: string) => name.split(" ")[0];

/** The served customer's request, in a speech bubble over their head on the map. */
export function MapBubble({ customer, x, y, stageW, popKey, onHint }: Props) {
  const w = Math.min(MAX_W, stageW - EDGE * 2);
  const left = Math.min(Math.max(x - w / 2, EDGE), stageW - w - EDGE);
  return (
    <div className="map-bubble-anchor" style={{ left, top: y, width: w }}>
      <motion.div
        key={popKey}
        className="bubble map-bubble"
        style={{ ["--tail" as string]: `${x - left}px` }}
        initial={{ opacity: 0, y: 8, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: DUR.enter, ease: EASE.snap }}
      >
        <span className="bubble-name hud-font">{customer.order.customer}</span>
        {customer.complaint ? (
          <>
            <p className="complaint">“{customer.complaint.text}”</p>
            <p className="asked">Tadi minta: “{customer.order.request}”</p>
          </>
        ) : (
          <p>“{customer.order.request}”</p>
        )}
        {customer.usedHint ? (
          <p className="plain">“{customer.order.plainRequest}”</p>
        ) : (
          <button className="px-btn tiny hint-btn" onClick={onHint}>
            ? Maksudnya gimana, {honorific(customer.order.customer)}?
          </button>
        )}
      </motion.div>
    </div>
  );
}
