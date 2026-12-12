import { useRef, useState } from "react";
import { tileBg } from "../art/tiles";
import { CATEGORIES } from "../game/labels";
import { ITEMS } from "../game/state";
import type { Basket, CategoryId, Item } from "../game/types";
import { ShelfItem } from "./ShelfItem";

type Props = {
  basket: Basket;
  locked: boolean;
  onAdd: (itemId: string, from: HTMLElement) => void;
};

const PER_ROW = 3;
const rowsOf = (items: Item[]) =>
  Array.from({ length: Math.ceil(items.length / PER_ROW) }, (_, i) =>
    items.slice(i * PER_ROW, i * PER_ROW + PER_ROW),
  );
const ROWS = Object.fromEntries(
  CATEGORIES.map((c) => [
    c.id,
    rowsOf(ITEMS.filter((i) => i.category === c.id)),
  ]),
) as Record<CategoryId, Item[][]>;
const CATEGORY_OF = Object.fromEntries(
  ITEMS.map((i) => [i.id, i.category]),
) as Record<string, CategoryId>;

export function Shelf({ basket, locked, onAdd }: Props) {
  const [tab, setTab] = useState<CategoryId>("pipa");
  const shelfRef = useRef<HTMLDivElement>(null);

  // How many things in the basket come from each department, shown on its tab.
  const inBasket: Partial<Record<CategoryId, number>> = {};
  for (const [id, qty] of Object.entries(basket)) {
    const c = CATEGORY_OF[id];
    if (c) inBasket[c] = (inBasket[c] ?? 0) + qty;
  }

  const choose = (id: CategoryId) => {
    setTab(id);
    shelfRef.current?.scrollTo({ top: 0 });
  };

  return (
    <>
      <div
        className="shelf-tabs hud-font"
        role="tablist"
        aria-label="Kategori barang"
      >
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={tab === c.id}
            className={`shelf-tab ${tab === c.id ? "on" : ""}`}
            onClick={() => choose(c.id)}
          >
            {c.label}
            {inBasket[c.id] ? (
              <span className="tab-count">{inBasket[c.id]}</span>
            ) : null}
          </button>
        ))}
      </div>
      <div
        className="shelf"
        ref={shelfRef}
        style={tileBg("shelfBack")}
        aria-label="Rak barang"
        role="tabpanel"
      >
        {ROWS[tab].map((row, r) => (
          <div className="shelf-row" key={r}>
            <div className="plank" style={tileBg("plank")} />
            {row.map((item) => (
              <ShelfItem key={item.id} item={item} qty={basket[item.id] ?? 0} locked={locked} onAdd={onAdd} />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
