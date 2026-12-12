import { motion } from "motion/react";
import { itemSprite } from "../art/items";
import type { Item } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

type Props = {
  item: Item;
  qty: number;
  locked: boolean;
  /** Sprite scale: 3 on the phone shelf, 2 on the desktop walls. */
  scale?: number;
  /** Show the hint under the name (phone) or only as a hover tooltip (desktop). */
  compact?: boolean;
  onAdd: (itemId: string, from: HTMLElement) => void;
};

/** One item on a shelf: tap to put it in the basket. Shared by the phone shelf and the desktop walls. */
export function ShelfItem({ item, qty, locked, scale = 3, compact = false, onAdd }: Props) {
  return (
    <motion.button
      className={`shelf-item ${compact ? "compact" : ""}`}
      disabled={locked}
      title={compact ? `${item.name}: ${item.hint}` : undefined}
      whileTap={{ scale: 1.12 }}
      transition={{ duration: DUR.tap, ease: EASE.snap }}
      onClick={(e) => onAdd(item.id, e.currentTarget.querySelector("img") ?? e.currentTarget)}
    >
      <span className="shelf-sprite">
        <Sprite sprite={itemSprite(item.id)} scale={scale} alt={item.name} />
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
        {!compact && <span className="tag-hint">{item.hint}</span>}
      </span>
    </motion.button>
  );
}
