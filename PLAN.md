# Cuida a Any v2 — Master Plan

Living document. Updated as phases close. `AGENTS.md` holds implementation memory; this file holds direction and scope.

## Goal

A professional, bug-free virtual pet game (Pou + Tamagotchi as quality north) that Kael plays with Any, not an alpha.

- Core: care for Any (stats, rooms, feeding, bathing, sleeping, petting) — already built.
- Meta: coins earned through minigames and daily care, spent in a shop (outfits/accessories, room themes, premium food, toys, new pets, decoration).
- Accounts (username + password, Worker + D1) once the economy is validated locally; local-first, sync later.
- Quality bar: no known bugs, every flow tested, nothing half-finished, every phase deployable.

## Ground rules (from Kael)

- Step by step, one thing at a time. No piling features on.
- **Sprites are Kael's job** (Any frames, foods, bath items, outfits, toys, pets, icons). This agent only produces **procedural backgrounds** (the existing `src/backdrop/` pipeline and future variants/themes). Never draw or generate replacement sprites for game objects.
- All 112 current food sprites and the soap/shower sprites will be **replaced later by Kael**, and the food list will be **purged** with the new set. Code must not depend on any specific asset, id, or count.
- Purple is Kael's general preference, but this game follows the cozy palette derived from the backdrops (decided 12-30).
- No comments in code. No new deps if something existing solves it. `check` + `build` + tests before committing. Deploy at the close of each phase.

## Decisions log

| Date | Decision |
|---|---|
| 12-30 | Game type: virtual pet with progression + coins/shop; minigames fund the economy. |
| 12-30 | Storage: local first (localStorage); accounts (user + password) in phase 3 before/with economy going online. |
| 12-30 | Order: solid base → local economy → accounts + sync → catalog items one by one. |
| 12-30 | New UI palette derived from the procedural backdrops (warm cozy), all colors through CSS variables. |
| 12-30 | Debug menu in production: hidden key combo `Ctrl+Alt+Shift+Backquote` (dev keeps backquote/F9). No `?debug` URL in prod. |
| 12-30 | Deploy at the end of every completed phase to `cuida-a-any.pages.dev`. |
| 12-30 | Food purge happens later, together with Kael's sprite batch; base phase only removes the dependency on specific ids/assets. |

## Phases

### Phase 1 — Solid base (in progress)

Objective: zero known bugs, robust persistence, testable foundation, and the missing "real game" shell (loading, onboarding, settings, PWA, fresh palette). No new gameplay.

**1.1 Robustness (from the 12-30 audit)**

| # | Issue | Files |
|---|---|---|
| 1 | Time does not pass while the tab is hidden; decay is a fixed 1/60 min per tick. Move to real clock delta (`Date.now()` diff), call `applyOffline()` on `visibilitychange` → visible. | `src/core/simulate.ts`, `src/main.ts`, `src/core/state.ts` |
| 2 | Corrupt save latches `memoryOnly = true` forever and is never cleaned. Backup raw value to `any2_save_corrupt`, remove key, keep saving. Transient write errors must not latch. `resetSave` clears the flag. | `src/core/state.ts` |
| 3 | Multi-tab overwrite. Second tab detects the first (lock/heartbeat via localStorage + `storage` event), shows overlay, stops writing; "Use here" button takes over. | `src/core/state.ts`, `src/ui/*` |
| 4 | `DEFAULT_FOOD_ID = 'agua'` crashes if purged; `FOODS[0]` fallback + handle empty catalog. Kind semantics (`bebida`, `medicina`) moved to data in `FoodKind` config. | `src/game/systems/plate.ts`, `src/core/actions/eating.ts`, `src/game/scenes/RoomScene.ts`, `src/content/foods.ts` |
| 5 | Missing food texture is silent (invisible food / broken img). Fallback + warning in plate and pantry. | `src/game/systems/plate.ts`, `src/ui/pantry.ts` |
| 6 | Real migrations by `v`: never wipe fields on load, refuse to overwrite a newer save version (`v > SAVE_VERSION`), one migration function per step. | `src/core/state.ts` |
| 7 | `roomId in ROOMS` walks the prototype chain → `Object.hasOwn` / `ROOM_ORDER.includes`. | `src/core/state.ts` |
| 8 | `fullUntil` from save is unbounded → clamp to `now + FULL_HOLD_MS`. | `src/core/state.ts` |
| 9 | `applyOffline` neglect penalty over-applies across long windows; integrate per minute. | `src/core/simulate.ts` |
| 10 | Single save choke point with throttle (no `saveGame()` on every pet stroke; bathroom/debug included). | `src/core/state.ts`, `src/core/actions/petting.ts`, `src/game/systems/bathroom.ts` |
| 11 | `pointerActive` not reset on scene `create`; stale `roomId` during fade for shortcuts; `Any` eat/refuse ignored when asleep in another room. | `src/game/scenes/RoomScene.ts`, `src/ui/shortcuts.ts`, `src/game/entities/Any.ts` |
| 12 | Debug shipped to production: gate behind `Ctrl+Alt+Shift+Backquote` (prod) and dev flag; `URLSearchParams` instead of substring `includes('debug')`. | `src/ui/debugMenu.ts`, `src/dev/console.ts`, `src/main.ts` |
| 13 | Right-click context menu on canvas; resize resets pan. | `src/game/config.ts`, `src/game/scenes/RoomScene.ts` |
| 14 | `WORLD` size hardcoded twice in backdrop code. | `src/backdrop/index.ts`, `src/backdrop/projection.ts` |
| 15 | Dead code / unused exports; `AGENTS.md` and `README.md` drift. | see audit (P2 #28, #29) |

**1.2 Kael-reported bugs**

- **Double mouth sound when feeding near Any's mouth (intermittent):** a single owner for the mouth-open sound. `openMouth(true)` and `playEat`/feed paths can both call `playNaa`; the 350 ms cooldown does not cover the full eat start sequence. One call site, deterministic cooldown tied to the `naa` clip.
- **Soap tap must not bubble Any:** only dragging the soap over Any adds bubbles. Tap keeps feedback (click sound) but no `applySuds()`.
- **Hand cursor on every interactive object (PC):** fridge, bed, wardrobe, food, soap, shower, Any, and any future hotspot. Single hover-cursor resolver in `RoomScene`.

**1.3 Input and camera**

- Desktop pan: drag with mouse on empty space (interactives already claim their pointerdown); keep touch pan.
- Minimum zoom so `floorY` (≈1290–1298) is always visible on wide/short viewports; center on the room floor rather than the world center when needed.
- Preserve pan across resize when only viewport chrome (URL bar) changes.
- Hotspots and bath objects: proper hover cursor and no conflicting drag/pan.

**1.4 Asset decoupling (for Kael's replacement batch)**

- `src/content/assets.ts`: per-asset metadata — Any frames (key, origin, content bounds, display size), bath objects (image, display size, hitbox, offsets, shower head), food display size and plate hit rect.
- Changing a sprite becomes a one-entry data edit, not code edits across `Any.ts`, `bathroom.ts`, `plate.ts`.
- Same pipeline feeds the future shop catalog (image per item, stable ids).

**1.5 New foundations**

- Save v5: adds `settings { muted, volume }`, `onboarded`, real version chain from v3/v4.
- Settings sheet: sound (mute + volume slider, persisted), data (export save JSON / import validated file), plus existing Background list.
- Loading screen: static HTML loader shown before JS boots + real Phaser preload progress bar; smooth handoff to the game, no flash.
- Onboarding: first-run dismissible intro explaining bars, rooms, and kitchen.
- PWA: `manifest.webmanifest`, icons derived from current `any_normal.webp` (regenerable), service worker with versioned cache + update notice, offline play.
- Palette: `diseniador` derives tokens from the procedural backdrops (warm cozy), replaces hardcoded colors in `base.css`, `ui.css`, `settings.css`, `interiors.css`, `debug.css`.
- Cleanup: unpublished exports, duplicated constants, README with dev/test/build/deploy commands, `AGENTS.md` synced.

**1.6 Tests**

- Vitest (dev-only dep) for pure core: decay/offline integration, save migrations (v3/v4 → v5), fullUntil clamp, feed/refuse rules, room navigation, expression selection, save import validation.
- Asset integrity test: every `FOODS` entry has `public/assets/comida/<id>.webp`; placeholder check for Any/bath assets.
- Headless E2E smoke script in the repo (`scripts/smoke.mjs`, CDP, no new runtime dep): boot, room change, feed, bath drag, sleep, sheets, onboarding, resize.
- `npm test` = check + unit + integrity + smoke. `check` + `build` green before every commit.

**Done when:** audit P1 items fixed, Kael's three bugs fixed, all new foundations in place, tests green at 1366×625, 390×844, 320×640, palette reviewed, deployed to production.

### Phase 2 — Local economy (planned, not started)

- Coins balance in save, earn/lose rules (daily care, streak, minigames with cooldown/daily cap).
- One polished minigame first, mechanics + rules designed before art; sprites chosen after Kael's new batch (existing sprites will be replaced).
- Data-driven shop (catalog entries: id, category, price, owned, equip). First products depend on Kael's new sprites; backgrounds/themes are the agent's procedural part.
- Daily missions/streak and achievements skeleton, all backed by unit tests.

### Phase 3 — Accounts and sync (planned)

- Cloudflare Worker (Hono) + D1, PBKDF2 100k passwords (same pattern as MocchiStream V2), token sessions.
- Local-first: guest play always works; registering merges/uploads the local save; conflict policy defined before building.
- Server clock for offline decay to avoid client clock trust issues.

### Phase 4 — Catalog, one item type at a time (planned)

Order to be agreed with Kael's asset batches: outfits/accessories, room themes/backgrounds (procedural), premium food, toys, new pets, decoration.

## Verification protocol

- `npm run check`, `npm test`, `npm run build` before every commit.
- Headless browser checks with CDP at 1366×625, 390×844, 320×640; real screenshots reviewed for visual changes.
- `revisor` audit before deploy when the phase touched logic; `diseniador` owns visual changes.
- Deploy with `wrangler pages deploy dist --project-name cuida-a-any`; verify live HTML + assets.
