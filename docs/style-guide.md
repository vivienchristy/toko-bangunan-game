# Style guide

Read this before drawing any asset or writing any animation.

## Art style: pixel art

Every visual is pixel art drawn in code with the engine in `src/art/pixel.ts`. No image files.

- **Palette:** only the single-letter keys in `src/art/palette.ts`. Add a colour there first; never use raw hex in a sprite.
  - Added for item sprites: `x` sand `#efd9a6` (light step of the `sand` ramp `x`, `z`, `c`; used for pasir).
  - Added for the shopfront (Toko Bintang Utama Lestari): `A` `#f1c27d` / `E` `#d9a35e` wall yellow, `I` `#7d8fd8` / `i` `#5c6db8` wall blue, `j` `#b9c6f2` pastel blue, `J` `#34445a` glass, `K` `#3d302b` interior shadow, `N` `#c9ad5b` / `P` `#8a7433` folding gate, `Q` `#a8d8a0` pastel green, `U` `#dedad2` / `v` `#b8b2a8` pavement, `X` `#a6e03a` wheelbarrow, `Z` `#2f62c9` water tank. Ramps `tank` and `lime`.
- **Sizes:** items 16×16, customer busts 32×32, icons 8–12px, tiles 16×16 (planks and shutters 16×8).
- **Scale:** whole numbers only (items ×3 on the shelf, ×2 in the basket; customers ×4 in the scene). Never a fractional scale.
- **Outline:** draw fills only, then call `outline()` for the 1px `k` ink border. Tiles have no outline so they repeat seamlessly.
- **Light:** comes from the top-left. Use a 3-step ramp (light, mid, dark): `tubeH` shades by row, `tubeV` by column.
- **Customers:** built from parts (back, body, head, front hair/headwear, extras). Expressions change only brows, eyes and mouth (plus cheeks for happy and a red anger mark for annoyed).
- **UI:** fonts are Pixelify Sans (body) and Silkscreen (HUD, labels, buttons). Borders are notched pixel boxes (`--px-border`, `--px: 3px`). No rounded corners, gradients or blur.
- **Check:** every new sprite must appear on `#gallery` before it is used.

### UI colours (CSS)

`src/index.css` mirrors the palette as CSS variables: `--ink`, `--paper`, `--orange`, `--yellow`, `--gold`, `--red`, `--green`, `--wood*`, `--wall`.

## Motion tokens (M1b)

Use the `motion` library with the tokens in `src/motion/tokens.ts`. Never invent new easings or durations; add a token here first. Idle loops (customer bob, blinking button) use CSS `steps()` so they move in whole pixels.

| Token | Value | Use |
| --- | --- | --- |
| `ease.reveal` | `[0.16, 1, 0.3, 1]` | Things entering (customer, result card) |
| `ease.snap` | `[0.34, 1.56, 0.64, 1]` | Taps, pops, reaction bounce |
| `ease.organic` | `[0.45, 0, 0.55, 1]` | Items flying to the basket |
| `dur.tap` | 120ms | Item tap pop |
| `dur.fly` | 350ms | Item into basket |
| `dur.enter` | 450ms | Customer slides in |
| `dur.beat` | 600ms | Pause before the reaction |
| `dur.count` | 800ms | Score count-up |

### The six M1 motion moments

1. Item pops (scale 1 → 1.12 → 1) when tapped.
2. The item flies from the shelf into the basket.
3. The customer slides in from the left (the door).
4. A short beat after "Serahkan" before the reaction.
5. The reaction bounces and the face swaps.
6. The score counts up.

## Sound (M1b)

Chiptune effects synthesized with the Web Audio API in `src/audio/sfx.ts` (square and saw waves): tap, drop, remove, hint, hand-over, happy, okay, annoyed, coin, start. Each under 300ms, with a mute toggle in the HUD that is remembered.
