import { tileBg } from "../art/tiles";
import { CATEGORIES } from "../game/labels";
import { ITEMS } from "../game/state";
import type { Basket, CategoryId } from "../game/types";
import { ShelfItem } from "./ShelfItem";

type Props = {
  category: CategoryId;
  /** Items per plank. */
  cols: number;
  basket: Basket;
  locked: boolean;
  onAdd: (itemId: string, from: HTMLElement) => void;
  /** Small items with the hint on hover (tight walls), or big ones with the hint written under. */
  compact?: boolean;
};

/** A department's shelf unit: a sign on top, items standing on planks. */
export function ShopWall({
  category,
  cols,
  basket,
  locked,
  onAdd,
  compact = true,
}: Props) {
  const items = ITEMS.filter((i) => i.category === category);
  const rows = Array.from({ length: Math.ceil(items.length / cols) }, (_, r) =>
    items.slice(r * cols, r * cols + cols),
  );
  const title = CATEGORIES.find((c) => c.id === category)!.title;

  return (
    <section
      className={`shop-wall dept-${category}`}
      aria-label={`Rak ${title}`}
    >
      <h2 className="wall-sign hud-font">{title}</h2>
      <div className="wall-body" style={tileBg("shelfBack")}>
        {rows.map((row, r) => (
          <div
            className="wall-row"
            key={r}
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
          >
            <div className="plank" style={tileBg("plank")} />
            {row.map((item) => (
              <ShelfItem
                key={item.id}
                item={item}
                qty={basket[item.id] ?? 0}
                locked={locked}
                scale={compact ? 2 : 3}
                compact={compact}
                onAdd={onAdd}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
