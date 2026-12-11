import { motion } from "motion/react";
import { itemSprite } from "../art/items";
import { tileBg } from "../art/tiles";
import { ITEMS } from "../game/state";
import type { Basket } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

type Props = {
  basket: Basket;
  locked: boolean;
  onAdd: (itemId: string, from: HTMLElement) => void;
};

const PER_ROW = 3;
const ROWS = Array.from({ length: Math.ceil(ITEMS.length / PER_ROW) }, (_, i) =>
  ITEMS.slice(i * PER_ROW, i * PER_ROW + PER_ROW),
);

export function Shelf({ basket, locked, onAdd }: Props) {
  return (
    <div className="shelf" style={tileBg("shelfBack")} aria-label="Rak barang">
      {ROWS.map((row, r) => (
        <div className="shelf-row" key={r}>
          <div className="plank" style={tileBg("plank")} />
          {row.map((item) => {
            const qty = basket[item.id] ?? 0;
            return (
              <motion.button
                key={item.id}
                className="shelf-item"
                disabled={locked}
                whileTap={{ scale: 1.12 }}
                transition={{ duration: DUR.tap, ease: EASE.snap }}
                onClick={(e) => onAdd(item.id, e.currentTarget.querySelector("img") ?? e.currentTarget)}
              >
                <span className="shelf-sprite">
                  <Sprite sprite={itemSprite(item.id)} scale={3} alt={item.name} />
                  {qty > 0 && (
                    <motion.span
                      key={qty}
                      className="badge hud-font"
                      initial={{ scale: 1.8 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: DUR.tap * 2, ease: EASE.snap }}
                    >
                      {qty}
                    </motion.span>
                  )}
                </span>
                <span className="tag">
                  <span className="tag-name">{item.name}</span>
                  <span className="tag-hint">{item.hint}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
