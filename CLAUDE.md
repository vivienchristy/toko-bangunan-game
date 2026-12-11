# Toko Bangunan Game

A casual shop game set in an Indonesian toko bangunan (building-supply store). Customers ask for items in tukang slang; the player decodes the request and assembles the right basket. The full PRD lives in the "Toko Bangunan Game — PRD" Claude Doc.

## Current milestone

**M1b — pixel art, motion and sound.** One customer at a time, one shelf of pipes & fittings, 6 scenarios in shuffled order. Everything is pixel art drawn in code (`src/art/`), with the six motion moments and chiptune SFX. This is the build that goes to playtest.

Open `#gallery` to see every sprite side by side.

Out of scope until later milestones: multiple customers, patience meters, delivery, money, upgrades, music.

## Rules

- In-game text is Bahasa Indonesia. Code, comments and docs are English.
- Mobile-first portrait (design at 390×844, must still work on desktop).
- All content lives in `src/data/*.json`, never hard-coded in components.
- Never add purchase prices, supplier names or codes, markup, or stock levels. Never commit a raw inventory export.
- Items and scenarios marked `"verified": false` are drafts until the store owners confirm them.
- Every visual, animation and sound is made in code: pixel sprites via `src/art/pixel.ts`, the `motion` library, Web Audio. Fonts are the only outside asset. Read `docs/style-guide.md` before drawing or animating anything.
- Scoring logic stays pure in `src/game/scoring.ts` and is covered by `npm test`.

## Workflow

- Plan mode before each feature, one feature per session, a commit after each.
- Explain every new game-dev concept when it is introduced (game loop, state machine, scenes).

## Commands

- `npm run dev` — local dev server
- `npm test` — scoring tests
- `npm run build` — type-check and build

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: tests, build, then publish to GitHub Pages. A failing test blocks the publish. `vite.config.ts` uses `base: './'` so the build works under the Pages subpath. The repo is public (free Pages needs that), so keep the data rules above strict: nothing from the real shop's books ever gets committed.
