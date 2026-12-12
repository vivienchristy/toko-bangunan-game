# Toko Bangunan Game

A casual shop game set in an Indonesian toko bangunan (building-supply store). Customers ask for items in tukang slang; the player decodes the request and assembles the right basket. The full PRD lives in the "Toko Bangunan Game — PRD" Claude Doc.

## Current milestone

**M2 — the rush.** A day is 3 minutes of open shop (game clock, `src/game/rush.ts`). Customers arrive on their own (and at once whenever nobody is left waiting, so the counter is never idle), up to 2 at the counter on day 1 and 3 after, each with a patience meter; they walk out (0 points) if it runs out. Tap a customer to serve them; each has their own basket. After closing time no one new comes, and the day ends when the counter is empty. Later days get busier (shorter patience, faster arrivals). Requests come from templates (`src/game/orders.ts`) across five shelf departments. The reducer in `src/game/state.ts` runs the shop on TICK actions; everything random is decided up front in `planDay`, so the reducer stays pure and testable.

Open `#gallery` to see every sprite side by side.

Out of scope until later milestones: delivery, money, upgrades, music.

## Rules

- In-game text is Bahasa Indonesia. Code, comments and docs are English.
- Mobile-first portrait (design at 390×844). Inside the shop (`ShopFloor`, art in `src/art/interior.ts`) is one strip of the back wall: semen, pipa, paku, the kasir till in the middle with customers behind it, cat, listrik. The shopkeeper walks between zones (walking takes time, `WALK_*` in `Store.tsx`); arriving at a rack opens it up close (`RackPanel`), and Serahkan walks back to the till first. On a phone the camera follows the shopkeeper; screens at least 1024×640 (`useIsDesktop`) see the whole shop, plus keyboard shortcuts (← → walk, 1-3, Enter, H, Esc). Check both layouts when changing the store screen. Picked items drop into the customer's red kresek on the till; bulky goods (`BULKY` in `src/game/bag.ts`: sacks, 4 m pipes, tiles, bricks, rebar) stand beside it instead.
- All content lives in `src/data/*.json`, never hard-coded in components.
- Never add purchase prices, supplier names or codes, markup, or stock levels. Never commit a raw inventory export.
- Items and requests use common, generic toko bangunan goods and everyday Indonesian shop talk. No real brands.
- A request template must make sense for every value of its `vars` and every customer in `who`; `npm test` checks that items exist and no `{blank}` is left unfilled.
- Every visual, animation and sound is made in code: pixel sprites via `src/art/pixel.ts`, the `motion` library, Web Audio. Fonts are the only outside asset. Read `docs/style-guide.md` before drawing or animating anything.
- Scoring logic stays pure in `src/game/scoring.ts` and is covered by `npm test`.

## Workflow

- Plan mode before each feature, one feature per session, a commit after each.
- Explain every new game-dev concept when it is introduced (game loop, state machine, scenes).

## Commands

- `npm run dev` — local dev server
- `npm test` — scoring, order-generation, rush and save tests
- `npm run build` — type-check and build

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: tests, build, then publish to GitHub Pages. A failing test blocks the publish. `vite.config.ts` uses `base: './'` so the build works under the Pages subpath. The repo is public (free Pages needs that), so keep the data rules above strict: nothing from the real shop's books ever gets committed.
