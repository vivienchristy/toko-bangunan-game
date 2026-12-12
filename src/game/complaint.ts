/**
 * When the bag isn't right, the customer hands it back and says what's wrong.
 * The first time they only point the way (which rack, more or fewer); after
 * that they say exactly what they want. Each try picks a different line.
 */
import { CATEGORIES } from "./labels";
import { itemById } from "./state";
import type { LineResult, ScoreResult } from "./types";

type Problem = Extract<LineResult, { kind: "missing" | "wrong-qty" | "extra" }>;

/** What's wrong with a bag, most important first: missing, then amounts, then extras. */
export function problemsIn(r: ScoreResult): Problem[] {
  const order = { missing: 0, "wrong-qty": 1, extra: 2 } as const;
  return r.lines
    .filter((l): l is Problem => l.kind === "missing" || l.kind === "wrong-qty" || l.kind === "extra")
    .sort((a, b) => order[a.kind] - order[b.kind]);
}

const pick = (lines: string[], tries: number) => lines[(tries - 1) % lines.length];
const rackOf = (itemId: string) => CATEGORIES.find((c) => c.id === itemById(itemId).category)!.title;

function say(p: Problem, tries: number): string {
  const specific = tries >= 2;
  switch (p.kind) {
    case "missing": {
      const item = itemById(p.slot.accept[0]);
      if (!specific)
        return pick(
          [
            `Lho, kok bukan ini? Yang saya cari ada di rak ${rackOf(item.id)}, Mas.`,
            `Bukan ini, Mas. Coba lihat lagi di rak ${rackOf(item.id)}.`,
          ],
          tries,
        );
      return pick(
        [
          `Masih salah, Mas. Saya kan maunya ${item.name} ×${p.slot.qty}. Coba ambil yang bener ya.`,
          `Aduh, bukan. ${item.name} ×${p.slot.qty}, itu yang saya cari.`,
          `Mas, saya perlunya ${item.name}, ${p.slot.qty} aja. Tolong ya.`,
        ],
        tries,
      );
    }
    case "wrong-qty": {
      const name = itemById(p.itemId).name;
      const fewer = p.qty < p.wanted;
      if (!specific)
        return fewer
          ? pick([`Barangnya bener, tapi kurang, Mas.`, `Kok cuma segini? Kurang ini.`], tries)
          : pick([`Kebanyakan ini, Mas. Saya nggak perlu sebanyak itu.`, `Wah, kelebihan. Kurangin dong.`], tries);
      return pick(
        [
          `${name}-nya ${p.wanted}, Mas, bukan ${p.qty}. Coba dihitung lagi.`,
          `Saya kan mintanya ${p.wanted}. Ini ${p.qty}.`,
        ],
        tries,
      );
    }
    case "extra": {
      const name = itemById(p.itemId).name;
      return pick(
        [`${name} ini buat apa, Mas? Saya nggak minta itu.`, `Yang ${name} nggak usah, Mas. Saya nggak perlu.`],
        tries,
      );
    }
  }
}

/** What the customer says on handing the bag back the `tries`-th time (1 = first). */
export function complaintFor(r: ScoreResult, tries: number): string {
  const [first, ...rest] = problemsIn(r);
  if (!first) return "";
  const more = rest.length > 0 ? " Terus masih ada yang lain juga." : "";
  return say(first, tries) + more;
}
