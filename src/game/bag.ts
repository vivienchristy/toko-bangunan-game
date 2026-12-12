import type { Basket } from "./types";

/**
 * Goods too big or heavy for a kresek: they go on the counter beside the bag,
 * like at a real toko bangunan (a sack of cement, a 4 m pipe, a box of tiles).
 */
export const BULKY = new Set([
  "pipa-1/2",
  "pipa-3/4",
  "semen",
  "pasir",
  "bata",
  "keramik",
  "besi",
]);

export const isBulky = (itemId: string) => BULKY.has(itemId);

/** How full the kresek looks: 0 empty, 1 a little, 2 half, 3 full. Bulky goods don't count. */
export function bagLevel(basket: Basket): 0 | 1 | 2 | 3 {
  const n = Object.entries(basket).reduce(
    (s, [id, q]) => s + (isBulky(id) ? 0 : q),
    0,
  );
  return n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3;
}

/** Basket split into what goes in the bag and what stands beside it, in the order they were added. */
export function packBasket(basket: Basket) {
  const entries = Object.entries(basket).filter(([, q]) => q > 0);
  return {
    inBag: entries.filter(([id]) => !isBulky(id)),
    beside: entries.filter(([id]) => isBulky(id)),
  };
}
