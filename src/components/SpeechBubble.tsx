import { AnimatePresence, motion } from "motion/react";
import type { Customer } from "../game/state";
import { DUR, EASE } from "../motion/tokens";

type Props = {
  customer: Customer | undefined;
  /** Which counter spot the active customer stands in, so the tail points at them. */
  slot: number;
  slots: number;
  closed: boolean;
  onHint: () => void;
};

/** "Pak Darto" -> "Pak", so the hint button can say "Maksudnya gimana, Pak?" */
const honorific = (name: string) => name.split(" ")[0];

/** The request of the customer being served. */
export function SpeechBubble({ customer, slot, slots, closed, onHint }: Props) {
  const tail = `${((slot + 0.5) / slots) * 100}%`;

  return (
    <div className="bubble-row">
      <AnimatePresence mode="wait" initial={false}>
        {customer ? (
          <motion.div
            key={`${customer.uid}:${customer.complaint?.at ?? 0}`}
            className="bubble"
            style={{ ["--tail" as string]: tail }}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: DUR.tap, ease: EASE.snap }}
          >
            <span className="bubble-name hud-font">
              {customer.order.customer}
            </span>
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
        ) : (
          <motion.p
            key="idle"
            className="bubble idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.tap }}
          >
            {closed
              ? "Toko sudah tutup. Sebentar lagi beres!"
              : "Menunggu pelanggan datang..."}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
