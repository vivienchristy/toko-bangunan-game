import { motion } from "motion/react";
import { ZONES, type ZoneId } from "../art/interior";
import { CATEGORIES } from "../game/labels";
import type { Basket, CategoryId } from "../game/types";
import { DUR, EASE } from "../motion/tokens";
import { ShopWall } from "./ShopWall";

type PanelProps = {
  category: CategoryId;
  cols: number;
  basket: Basket;
  locked: boolean;
  onAdd: (itemId: string, from: HTMLElement) => void;
  onBack: () => void;
  onWalk: (id: ZoneId) => void;
};

const RACKS = ZONES.filter((z) => z.id !== "kasir").map(
  (z) => z.id as CategoryId,
);
const titleOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!.title;

/** The rack the shopkeeper is standing at, up close: tap items to put them in the bag. */
export function RackPanel({
  category,
  cols,
  basket,
  locked,
  onAdd,
  onBack,
  onWalk,
}: PanelProps) {
  const i = ZONES.findIndex((z) => z.id === category);
  const left = ZONES[i - 1];
  const right = ZONES[i + 1];
  return (
    <motion.div
      key={category}
      className="rack-panel"
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: DUR.tap * 2, ease: EASE.snap }}
    >
      <div className="rack-nav">
        <button className="px-btn tiny" onClick={onBack}>
          ◂ KASIR
        </button>
        <span className="rack-nav-side">
          {left && left.id !== "kasir" && (
            <button
              className="px-btn tiny"
              onClick={() => onWalk(left.id)}
              aria-label="Rak sebelah kiri"
            >
              ◂
            </button>
          )}
          {right && right.id !== "kasir" && (
            <button
              className="px-btn tiny"
              onClick={() => onWalk(right.id)}
              aria-label="Rak sebelah kanan"
            >
              ▸
            </button>
          )}
        </span>
      </div>
      <ShopWall
        category={category}
        cols={cols}
        compact={false}
        basket={basket}
        locked={locked}
        onAdd={onAdd}
      />
    </motion.div>
  );
}

/** At the till: where everything is, so you know which rack to walk to. */
export function RackMap({
  onWalk,
  desktop,
}: {
  onWalk: (id: ZoneId) => void;
  desktop: boolean;
}) {
  return (
    <div className="rack-map">
      <p className="rack-map-tip">
        {desktop
          ? "Klik rak di toko, atau jalan pakai panah ← ↑ → ↓."
          : "Ketuk rak di toko untuk jalan ke sana."}
      </p>
      <div className="rack-map-list">
        {RACKS.map((id) => (
          <button
            key={id}
            className={`rack-chip hud-font dept-${id}`}
            onClick={() => onWalk(id)}
          >
            {titleOf(id)}
          </button>
        ))}
      </div>
    </div>
  );
}
