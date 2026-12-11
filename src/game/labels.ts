import type { CategoryId, Reaction } from "./types";

export const REACTION_LABEL: Record<Reaction, string> = {
  happy: "Senang!",
  okay: "Lumayan",
  annoyed: "Kesal!",
};

/** Shelf tabs, in display order. */
export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "pipa", label: "PIPA" },
  { id: "semen", label: "SEMEN" },
  { id: "cat", label: "CAT" },
  { id: "paku", label: "PAKU" },
  { id: "listrik", label: "LISTRIK" },
];
