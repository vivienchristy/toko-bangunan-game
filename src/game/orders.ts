/**
 * Builds each day's customers. This is "procedural content": instead of
 * writing every order by hand, we write templates with blanks (wording,
 * quantities, who asks) and fill the blanks with dice rolls each day.
 *
 * Everything takes an `rng` (a function returning 0..1) so tests can pass a
 * fixed sequence and get the same day every time.
 */
import { AVATAR_IDS, type AvatarId } from "../art/customers";
import type { Reaction, Scenario, ScenarioTemplate, Slot } from "./types";

export type Rng = () => number;

export const CUSTOMERS_PER_DAY = 6;
const MAX_PER_CATEGORY = 2;

/** Each face in the cast can go by a few names, so the same face isn't always the same person. */
export const NAMES: Record<AvatarId, string[]> = {
  darto: ["Pak Darto", "Pak Harjo", "Pak Slamet"],
  sri: ["Bu Sri", "Bu Siti", "Bu Yati"],
  joko: ["Mas Joko", "Mas Andi", "Mas Rizky"],
  ani: ["Bu Ani", "Bu Rina", "Bu Wati"],
  budi: ["Pak Budi", "Pak Hendra", "Pak Gunawan"],
  udin: ["Bang Udin", "Bang Jali", "Bang Rojak"],
};

const LINES: Record<Reaction, string[]> = {
  happy: ["Mantap, pas!", "Sip, langsung bisa kerja.", "Wah lengkap, makasih banyak!", "Cepet juga, mantap!"],
  okay: [
    "Hmm, bisa lah ini.",
    "Ya sudah, nanti kalau kurang saya balik lagi.",
    "Oke, kurang sedikit tapi gapapa.",
    "Lumayan, nanti saya cari sisanya.",
  ],
  annoyed: [
    "Lho, bukan ini yang saya maksud...",
    "Aduh, salah ini.",
    "Kok gini? Bukan ini yang saya cari.",
    "Hmm, kayaknya salah dengar ya?",
  ],
};

const WORDS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh"];

export const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** "{n} batang, {n.w} lonjor" with n=3 -> "3 batang, tiga lonjor" */
export function fill(text: string, values: Record<string, number>): string {
  return text.replace(/\{(\w+)(\.w)?\}/g, (whole, name: string, word?: string) => {
    if (!(name in values)) return whole;
    const v = values[name];
    return word ? (WORDS[v] ?? String(v)) : String(v);
  });
}

/** Turns one template into a concrete order for a given customer. */
export function buildOrder(t: ScenarioTemplate, avatar: AvatarId, customer: string, rng: Rng): Scenario {
  const values: Record<string, number> = {};
  for (const [name, options] of Object.entries(t.vars ?? {})) values[name] = pick(options, rng);

  const slots: Slot[] = t.slots.map((s) => {
    const qty = typeof s.qty === "number" ? s.qty : values[s.qty];
    return s.extra ? { accept: s.accept, qty, qtyMax: qty + s.extra } : { accept: s.accept, qty };
  });

  return {
    id: t.id,
    customer,
    avatar,
    request: fill(pick(t.requests, rng), values),
    plainRequest: fill(t.plain, values),
    slots,
    forgotten: t.forgotten,
    lines: {
      happy: t.happy ?? pick(LINES.happy, rng),
      okay: pick(LINES.okay, rng),
      annoyed: pick(LINES.annoyed, rng),
    },
  };
}

/** Gives an order to a different face, with one of that face's names. */
export function recast(order: Scenario, avatar: AvatarId, nameIndex: number): Scenario {
  const names = NAMES[avatar];
  return { ...order, avatar, customer: names[nameIndex % names.length] };
}

/**
 * Picks the day's requests: no repeats within the day, a cap per category
 * (so every day mixes the shop's departments), and yesterday's requests only
 * if there aren't enough others. Then casts each request: a face that fits it,
 * preferring the face seen least recently, and a name not used yet today.
 */
export function buildDay(
  templates: ScenarioTemplate[],
  rng: Rng,
  yesterday: string[] = [],
  count = CUSTOMERS_PER_DAY,
): Scenario[] {
  const cap = Math.max(MAX_PER_CATEGORY, Math.ceil(count / 5));
  const fresh = shuffle(templates.filter((t) => !yesterday.includes(t.id)), rng);
  const repeats = shuffle(templates.filter((t) => yesterday.includes(t.id)), rng);
  const perCategory: Record<string, number> = {};
  const chosen: ScenarioTemplate[] = [];

  for (const relaxed of [false, true]) {
    for (const t of [...fresh, ...repeats]) {
      if (chosen.length === count) break;
      if (chosen.includes(t)) continue;
      if (!relaxed && (perCategory[t.category] ?? 0) >= cap) continue;
      chosen.push(t);
      perCategory[t.category] = (perCategory[t.category] ?? 0) + 1;
    }
  }

  // Walk the day in order; each request takes the fitting face that was used longest ago.
  const lastUsed = new Map<AvatarId, number>(shuffle(AVATAR_IDS, rng).map((a, i) => [a, -100 + i]));
  const usedNames = new Set<string>();
  return chosen.map((t, i) => {
    const fits = (t.who ?? AVATAR_IDS).filter((a) => AVATAR_IDS.includes(a));
    const avatar = fits.reduce((best, a) => (lastUsed.get(a)! < lastUsed.get(best)! ? a : best), fits[0]);
    lastUsed.set(avatar, i);
    const names = shuffle(NAMES[avatar], rng);
    const name = names.find((n) => !usedNames.has(n)) ?? names[0];
    usedNames.add(name);
    return buildOrder(t, avatar, name, rng);
  });
}
