/** Background tiles and small UI sprites. Tiles have no outline so they repeat seamlessly. */
import type { CSSProperties } from "react";
import { cached, createGrid, ellipse, outline, rect, set } from "./pixel";

export type TileId = "wall" | "plank" | "shelfBack" | "counter" | "awning" | "shutter";

export const tile = cached((id: TileId) => {
  switch (id) {
    case "wall": {
      const g = createGrid(16, 16);
      rect(g, 0, 0, 15, 15, "W");
      rect(g, 0, 7, 15, 7, "V");
      rect(g, 0, 15, 15, 15, "V");
      rect(g, 7, 0, 7, 6, "V");
      rect(g, 15, 8, 15, 14, "V");
      for (const [x, y] of [[3, 3], [11, 2], [5, 11], [12, 12]]) set(g, x, y, "V");
      return g;
    }
    case "plank": {
      const g = createGrid(16, 8);
      rect(g, 0, 0, 15, 0, "z");
      rect(g, 0, 1, 15, 5, "c");
      for (const [x, y] of [[2, 2], [3, 2], [9, 4], [10, 4], [11, 4], [14, 2]]) set(g, x, y, "C");
      rect(g, 0, 6, 15, 6, "C");
      rect(g, 0, 7, 15, 7, "e");
      return g;
    }
    case "shelfBack": {
      const g = createGrid(16, 16);
      rect(g, 0, 0, 15, 15, "C");
      rect(g, 0, 0, 0, 15, "e");
      rect(g, 8, 0, 8, 15, "e");
      for (const [x, y] of [[3, 4], [4, 4], [12, 10], [13, 10], [5, 13]]) set(g, x, y, "e");
      return g;
    }
    case "counter": {
      const g = createGrid(16, 16);
      rect(g, 0, 0, 15, 1, "z");
      rect(g, 0, 2, 15, 3, "c");
      rect(g, 0, 4, 15, 4, "e");
      rect(g, 0, 5, 15, 15, "C");
      rect(g, 0, 5, 0, 15, "e");
      rect(g, 2, 7, 13, 7, "c");
      rect(g, 2, 7, 2, 13, "c");
      rect(g, 3, 13, 13, 13, "e");
      rect(g, 13, 8, 13, 13, "e");
      return g;
    }
    case "awning": {
      const g = createGrid(16, 12);
      rect(g, 0, 0, 7, 8, "o");
      rect(g, 8, 0, 15, 8, "w");
      rect(g, 0, 0, 15, 0, "O");
      rect(g, 1, 9, 6, 9, "o");
      rect(g, 9, 9, 14, 9, "w");
      rect(g, 2, 10, 5, 10, "O");
      rect(g, 10, 10, 13, 10, "g");
      return g;
    }
    case "shutter": {
      const g = createGrid(16, 8);
      for (const y0 of [0, 4]) {
        rect(g, 0, y0, 15, y0, "w");
        rect(g, 0, y0 + 1, 15, y0 + 2, "g");
        rect(g, 0, y0 + 3, 15, y0 + 3, "G");
      }
      return g;
    }
  }
});

export type IconId = "coin" | "basket" | "soundOn" | "soundOff" | "clock" | "check" | "cross" | "bang" | "star" | "question" | "pause";

export const icon = cached((id: IconId) => {
  switch (id) {
    case "coin": {
      const g = createGrid(10, 10);
      ellipse(g, 5, 5, 4, 4, (x, y) => (x + y >= 9 ? "Y" : "y"));
      rect(g, 4, 3, 5, 6, "Y");
      set(g, 3, 2, "w");
      outline(g);
      return g;
    }
    case "basket": {
      const g = createGrid(16, 16);
      // handle
      ellipse(g, 8, 7, 5.5, 5, (x, y) => {
        const d = Math.hypot((x + 0.5 - 8) / 5.5, (y + 0.5 - 7) / 5);
        return y < 7 && d > 0.72 ? "e" : undefined;
      });
      rect(g, 1, 6, 14, 7, "C");
      for (let y = 8; y <= 14; y++) {
        const inset = Math.floor((y - 8) / 3);
        for (let x = 2 + inset; x <= 13 - inset; x++) {
          set(g, x, y, ((x >> 1) + (y >> 1)) % 2 ? "c" : "z");
        }
      }
      outline(g);
      return g;
    }
    case "soundOn":
    case "soundOff": {
      const g = createGrid(12, 10);
      rect(g, 1, 3, 3, 6, "w");
      rect(g, 4, 2, 4, 7, "w");
      rect(g, 5, 1, 5, 8, "w");
      if (id === "soundOn") {
        rect(g, 7, 3, 7, 6, "w");
        rect(g, 9, 1, 9, 2, "w");
        rect(g, 10, 3, 10, 6, "w");
        rect(g, 9, 7, 9, 8, "w");
      } else {
        for (const [x, y] of [[7, 3], [8, 4], [9, 5], [10, 6], [10, 3], [9, 4], [8, 5], [7, 6]]) set(g, x, y, "r");
      }
      return g;
    }
    case "check": {
      const g = createGrid(9, 9);
      for (const [x, y] of [[1, 4], [2, 5], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2]]) {
        set(g, x, y, "m");
        set(g, x, y + 1, "m");
      }
      outline(g);
      return g;
    }
    case "cross": {
      const g = createGrid(9, 9);
      for (let i = 1; i <= 7; i++) {
        set(g, i, i, "r");
        set(g, 8 - i, i, "r");
      }
      outline(g);
      return g;
    }
    case "bang": {
      const g = createGrid(9, 9);
      rect(g, 3, 1, 5, 5, "y");
      rect(g, 3, 7, 5, 7, "y");
      outline(g);
      return g;
    }
    case "star": {
      const g = createGrid(9, 9);
      rect(g, 4, 1, 4, 7, "y");
      rect(g, 1, 3, 7, 4, "y");
      rect(g, 3, 2, 5, 6, "y");
      set(g, 2, 7, "y");
      set(g, 6, 7, "y");
      set(g, 3, 4, "w");
      outline(g);
      return g;
    }
    case "question": {
      const g = createGrid(9, 9);
      rect(g, 2, 1, 6, 1, "l");
      rect(g, 6, 2, 6, 3, "l");
      rect(g, 4, 4, 5, 4, "l");
      rect(g, 4, 5, 4, 5, "l");
      rect(g, 4, 7, 4, 7, "l");
      set(g, 2, 2, "l");
      outline(g);
      return g;
    }
    case "pause": {
      const g = createGrid(10, 10);
      rect(g, 2, 1, 3, 8, "w");
      rect(g, 6, 1, 7, 8, "w");
      return g;
    }
    case "clock": {
      const g = createGrid(10, 10);
      ellipse(g, 5, 5, 4, 4, "w");
      rect(g, 5, 2, 5, 5, "k");
      rect(g, 5, 5, 7, 5, "k");
      outline(g);
      return g;
    }
  }
});

/** A tile as a CSS background, scaled up with pixels kept crisp. */
export function tileBg(id: TileId, scale = 3): CSSProperties {
  const t = tile(id);
  return {
    backgroundImage: `url("${t.src}")`,
    backgroundSize: `${t.w * scale}px ${t.h * scale}px`,
    imageRendering: "pixelated",
  };
}

