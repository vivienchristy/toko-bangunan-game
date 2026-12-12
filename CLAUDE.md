# Toko Bangunan Game

A casual shop game set in an Indonesian toko bangunan (building-supply store). Customers ask for items in tukang slang; the player decodes the request and assembles the right basket. The full PRD lives in the "Toko Bangunan Game — PRD" Claude Doc.

## Current milestone

**M2 — the rush.** A day is 3 minutes of open shop (game clock, `src/game/rush.ts`). Customers arrive on their own (and at once whenever nobody is left waiting, so the counter is never idle), up to 2 at the counter on day 1 and 3 after, each with a patience meter; they walk out (0 points) if it runs out. Tap a customer to serve them; each has their own basket. After closing time no one new comes, and the day ends when the counter is empty. Later days get busier (shorter patience, faster arrivals). Requests come from templates (`src/game/orders.ts`) across five shelf departments. The reducer in `src/game/state.ts` runs the shop on TICK actions; everything random is decided up front in `planDay`, so the reducer stays pure and testable.

Open `#gallery` to see every sprite side by side.

The home screen is the shopfront of "Toko Bintang Utama Lestari" with staff walking in (`src/components/Shopfront.tsx`); its record shows "Pelanggan senang" (happy customers). Background music and a sound panel (music/effects volume, mute) are in.

Out of scope until later milestones: delivery, upgrades.

## Next up (agreed with the owner, Dec 2026)

Improve the inside before anything else; multiplayer waits.
1. Balance walking time against patience so day 1 stays friendly (patience numbers predate walking and wrong-bag retries).
2. Customers walk in from the door to the counter instead of appearing.
3. Kembalian (giving change) as a challenge from day 3.
4. Phone: no kasir/payment walk yet (score is immediate there); the 14-item pipa rack scrolls at 1024×680.
5. Multiplayer, later: start with local co-op (two shopkeepers on one keyboard, arrows + WASD) to see if it's fun, before any online version (that needs a realtime server; GitHub Pages only serves files).

## Rules

- In-game text is Bahasa Indonesia. Code, comments and docs are English.
- Mobile-first portrait (design at 390×844). Inside the shop (`ShopFloor`, art in `src/art/interior.ts`) is one strip of the back wall: semen, pipa, paku, the kasir till in the middle with customers behind it, cat, listrik. The shopkeeper walks between zones (walking takes time, `WALK_*` in `Store.tsx`); arriving at a rack opens it up close (`RackPanel`), and Serahkan walks back to the till first. On a phone the camera follows the shopkeeper. Screens at least 1024×640 (`useIsDesktop`) get `ShopMap` instead: the shop from above (`src/art/shopMap.ts`), kasir at the back, racks left and right, customers at the counter in the middle; the map grows to fill its area (`mapSizeFor`, `mapLayout`). On the map the served customer's request is a speech bubble over their head (`MapBubble`), other waiting customers show "…" (a red "!" when patience runs low), and whatever the shopkeeper is at or heading for gets a bobbing ▼ (also on mouse hover). A wrong bag isn't scored: the customer hands it back with a complaint (`src/game/complaint.ts`: first try points to the rack or says more/fewer, later tries name the item; a different line each time), loses `WRONG_PATIENCE_MS` of patience, and costs `POINTS.retryPenalty` when finally served. They still walk out when patience runs out. Clicking a rack walks there by the shortest clean path (`mapPath`, a grid search that never goes through furniture); holding the arrow keys steers freely (`blocked`), and stopping in front of a rack opens it (`zoneAt`). Customers who are done walk out of the door (`Walker`, legs in `src/art/walker.ts` under their bust); served ones stop at the kasir first and pay the owner, and the HUD score counts up only when their coins land (`onPaidIn`). Footsteps play while the shopkeeper walks (`sfx.step`). The work panels sit in a column beside the map. Keyboard: arrows walk, 1-3, Enter, H, Esc; on a phone ← → move rack to rack. Check both layouts when changing the store screen. Picked items drop into the customer's red kresek on the till; bulky goods (`BULKY` in `src/game/bag.ts`: sacks, 4 m pipes, tiles, bricks, rebar) stand beside it instead.
- All content lives in `src/data/*.json`, never hard-coded in components.
- Never add purchase prices, supplier names or codes, markup, or stock levels. Never commit a raw inventory export.
- Items and requests use common, generic toko bangunan goods and everyday Indonesian shop talk. No real brands.
- The shop is inspired by a real one, but never put its address, phone number or brand logos in the game. Staff and customers are original characters.
- A request template must make sense for every value of its `vars` and every customer in `who`; `npm test` checks that items exist and no `{blank}` is left unfilled.
- Every visual, animation and sound is made in code: pixel sprites via `src/art/pixel.ts`, the `motion` library, Web Audio. Fonts are the only outside asset. Read `docs/style-guide.md` before drawing or animating anything. Sound goes through `src/audio/mixer.ts` (music and effects volume, mute, saved as `toko-audio-v1`); the shop's music loop is `src/audio/music.ts`, an original tune written as notes.
- Scoring logic stays pure in `src/game/scoring.ts` and is covered by `npm test`.

## Workflow

- Plan mode before each feature, one feature per session, a commit after each.
- Commit and push only when the owner asks. A push to `main` publishes the live game.
- The owner is a designer and writes in Indonesian and English; answer in the language they use.
- Explain every new game-dev concept when it is introduced (game loop, state machine, scenes).

## Commands

- `npm run dev` — local dev server
- `npm test` — scoring, order-generation, rush and save tests
- `npm run build` — type-check and build

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: tests, build, then publish to GitHub Pages. A failing test blocks the publish. `vite.config.ts` uses `base: './'` so the build works under the Pages subpath. The repo is public (free Pages needs that), so keep the data rules above strict: nothing from the real shop's books ever gets committed.
