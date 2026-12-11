import { AnimatePresence, motion } from "motion/react";
import type { Ref } from "react";
import { itemSprite } from "../art/items";
import { icon, tileBg } from "../art/tiles";
import { itemById } from "../game/state";
import type { Basket } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

type Props = {
  basket: Basket;
  locked: boolean;
  stripRef: Ref<HTMLDivElement>;
  onAdd: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onSubmit: () => void;
};

export function BasketBar({ basket, locked, stripRef, onAdd, onRemove, onSubmit }: Props) {
  const entries = Object.entries(basket);
  const total = entries.reduce((s, [, q]) => s + q, 0);

  return (
    <footer className="basket-bar" style={tileBg("counter")}>
      <div className="basket-panel">
        <div className="basket-head hud-font">
          <Sprite sprite={icon("basket")} scale={2} />
          <span>KERANJANG</span>
          <span className="basket-total">{total} barang</span>
        </div>
        <div className="basket-strip" ref={stripRef}>
          {entries.length === 0 && <p className="basket-empty">Ketuk barang di rak untuk diambil</p>}
          <AnimatePresence initial={false}>
            {entries.map(([id, qty]) => (
              <motion.div
                key={id}
                layout
                className="chip"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ duration: DUR.tap * 2, ease: EASE.snap }}
              >
                <Sprite sprite={itemSprite(id)} scale={2} alt={itemById(id).name} />
                <span className="chip-qty hud-font">×{qty}</span>
                <span className="chip-btns">
                  <button disabled={locked} aria-label={`Kurangi ${itemById(id).name}`} onClick={() => onRemove(id)}>
                    −
                  </button>
                  <button disabled={locked} aria-label={`Tambah ${itemById(id).name}`} onClick={() => onAdd(id)}>
                    +
                  </button>
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <button className="px-btn primary big" disabled={locked || entries.length === 0} onClick={onSubmit}>
        SERAHKAN ▸
      </button>
    </footer>
  );
}
