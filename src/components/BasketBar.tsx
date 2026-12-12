import { AnimatePresence, motion } from "motion/react";
import type { Ref } from "react";
import { itemSprite } from "../art/items";
import { icon, tileBg } from "../art/tiles";
import { itemById } from "../game/state";
import type { Basket } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { KresekBag } from "./KresekBag";
import { Sprite } from "./Sprite";

type Props = {
  /** Whose basket this is; undefined when nobody is being served. */
  owner: string | undefined;
  /** The served customer's uid, so the bag swaps when you switch customers. */
  ownerUid: number | null;
  basket: Basket;
  locked: boolean;
  compact: boolean;
  bagRef: Ref<HTMLDivElement>;
  onAdd: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onSubmit: () => void;
};

export function BasketBar({
  owner,
  ownerUid,
  basket,
  locked,
  compact,
  bagRef,
  onAdd,
  onRemove,
  onSubmit,
}: Props) {
  const entries = Object.entries(basket);
  const total = entries.reduce((s, [, q]) => s + q, 0);

  return (
    <footer className="basket-bar" style={tileBg("counter")}>
      <div className="basket-panel">
        <div className="basket-head hud-font">
          <Sprite sprite={icon("basket")} scale={2} />
          <span className="basket-owner">
            {owner ? `KERANJANG · ${owner}` : "KERANJANG"}
          </span>
          <span className="basket-total">{total} barang</span>
        </div>
        <div className="basket-row">
          <KresekBag
            basket={basket}
            owner={ownerUid}
            compact={compact}
            mouthRef={bagRef}
          />
          <div className="basket-strip">
            {entries.length === 0 && (
              <p className="basket-empty">
                {owner
                  ? "Ketuk barang di rak untuk diambil"
                  : "Belum ada yang dilayani"}
              </p>
            )}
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
                  <Sprite
                    sprite={itemSprite(id)}
                    scale={2}
                    alt={itemById(id).name}
                  />
                  <span className="chip-qty hud-font">×{qty}</span>
                  <span className="chip-btns">
                    <button
                      disabled={locked}
                      aria-label={`Kurangi ${itemById(id).name}`}
                      onClick={() => onRemove(id)}
                    >
                      −
                    </button>
                    <button
                      disabled={locked}
                      aria-label={`Tambah ${itemById(id).name}`}
                      onClick={() => onAdd(id)}
                    >
                      +
                    </button>
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <button
        className="px-btn primary big"
        disabled={locked || entries.length === 0}
        onClick={onSubmit}
      >
        SERAHKAN ▸
      </button>
    </footer>
  );
}
