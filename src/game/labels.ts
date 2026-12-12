import type { CategoryId, Reaction } from "./types";

export const REACTION_LABEL: Record<Reaction, string> = {
  happy: "Senang!",
  okay: "Lumayan",
  annoyed: "Kesal!",
};

/** Departments: `label` for the phone tabs, `title` for the desktop shelf signs. */
export const CATEGORIES: { id: CategoryId; label: string; title: string }[] = [
  { id: "pipa", label: "PIPA", title: "PIPA & AIR" },
  { id: "semen", label: "SEMEN", title: "SEMEN & PASIR" },
  { id: "cat", label: "CAT", title: "CAT & KUAS" },
  { id: "paku", label: "PAKU", title: "PAKU & BAUT" },
  { id: "listrik", label: "LISTRIK", title: "LISTRIK" },
];
