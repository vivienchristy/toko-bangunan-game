import { motion } from "motion/react";
import type { Ref } from "react";
import { BAG_TOP, bagSprite } from "../art/bag";
import { itemSprite } from "../art/items";
import { bagLevel, packBasket } from "../game/bag";
import { itemById } from "../game/state";
import type { Basket } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { Sprite } from "./Sprite";

type Props = {
  basket: Basket;
  /** Changes when a different customer is served, so their bag slides in. */
  owner: number | null;
  /** Small bag only (phone); the desktop also stands bulky goods beside it. */
  compact: boolean;
  /** Where flying items land. */
  mouthRef: Ref<HTMLDivElement>;
};

/** The customer's kresek on the till, filling up as items go in. */
export function KresekBag({ basket, owner, compact, mouthRef }: Props) {
  const level = bagLevel(basket);
  const { inBag, beside } = packBasket(basket);
  const count = inBag.reduce((s, [, q]) => s + q, 0);
  // Up to three different items poke out of the top.
  const peek = level > 0 ? inBag.slice(-3) : [];
  const bagScale = compact ? 2 : 3;

  return (
    <div className={`kresek-area ${compact ? "compact" : ""}`}>
      <motion.div
        key={owner ?? "none"}
        className="kresek"
        ref={mouthRef}
        initial={{ x: -30, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: DUR.enter, ease: EASE.snap }}
        aria-label={`Kantong: ${count} barang`}
      >
        <div className="kresek-back">
          <Sprite sprite={bagSprite(`${level}:back`)} scale={bagScale} alt="" />
        </div>
        <div
          className="kresek-peek"
          style={{ top: (BAG_TOP[level] + 3) * bagScale }}
        >
          {peek.map(([id], i) => (
            <span
              key={id}
              className="kresek-peek-item"
              style={{ ["--i" as string]: i - (peek.length - 1) / 2 }}
            >
              <Sprite
                sprite={itemSprite(id)}
                scale={compact ? 1 : 2}
                alt={itemById(id).name}
              />
            </span>
          ))}
        </div>
        {/* Squash and stretch each time something drops in. */}
        <motion.div
          key={count}
          className="kresek-body"
          initial={count > 0 ? { scaleY: 0.82, scaleX: 1.12 } : false}
          animate={{ scaleY: 1, scaleX: 1 }}
          transition={{ duration: DUR.tap * 3, ease: EASE.snap }}
        >
          <Sprite
            sprite={bagSprite(`${level}:front`)}
            scale={bagScale}
            alt=""
          />
        </motion.div>
      </motion.div>

      {!compact &&
        beside.map(([id, qty]) => (
          <motion.div
            key={id}
            className="kresek-bulky"
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: DUR.enter, ease: EASE.snap }}
          >
            <Sprite sprite={itemSprite(id)} scale={3} alt={itemById(id).name} />
            {qty > 1 && (
              <span className="kresek-bulky-qty hud-font">×{qty}</span>
            )}
          </motion.div>
        ))}
    </div>
  );
}
