# CUIDA A ANY v2

Any's virtual pet, from-scratch rewrite (Phaser 3 + TS strict + Vite). Public repo `KaelY22/cuida-a-any-v2`.
**Local only**: no prod deploy until Kael says so. v1 (`KaelY22/cuida-a-any`, archived) is asset source and reference only, no v1 code.

## RULES

- **Step by step**: Kael sets the pace; build only what he asks for; every detail matters.
- **Never view the food sprites** (Kael's rule). They are copied from v1 verbatim.
- No comments in code.

## DESIGN

Full spec: `~/Proyectos/config/docs/cuida-any-v2.md` (global config repo). Corrections to it (12-26):

- `any_somnolienta.webp` (formerly `any_sleep`) is the **sleepy expression** (low sueño), not the sleeping state. Sleeping reuses v1's `any_durmiendo.webp` (475×475).
- No wardrobe / no `outfit` (save v3 without `outfit`).
- **Step 5 (12-26)**: real illustrated backgrounds (Kael's: `sala`=livingroom, `cocina`=kitchen, `habitacion`=room) 3344×1882 kept at original resolution as webp q88 in `src/assets/backgrounds/`; `.room-bg--*` = `background: url(...) center / 2560px 1440px`. Palette retuned to the backgrounds: warm chocolate/caramel/cream (`--ink #3d2015`, `--ink-hard #2f160d`, `--paper #fff2e0`, `--paper-hi #fffaf3`, `--accent #e0834d`, `--accent-deep #a24e24`, `--ice #ffd8b4`, `--line rgba(61,32,21,.16)`, body bg `#2b160e`); stat colors unchanged (vivid on warm); icons stroke `#3d2015`; debug panel retinted dark chocolate.
- Kitchen: Kael's `table.png` (cookie table, alpha) trimmed + resized to 1400×682 → `public/assets/backgrounds/table.webp`; placed in `ROOMS.cocina.table {x:1280,y:1300,width:620}` (image origin bottom-center, display height = width × 682/1400, depth **3** above Any depth 2) so Any sits behind it; grounded with a soft ellipse shadow (`table.x`, `table.y - 8`, w×0.76 × w×0.12, `0x3a2418` α .16, depth 1). **No plate sprite** (step 6): the food image floats on the tabletop at `ROOMS.cocina.plate {x:1280,y:1079}` (depth 4). Food constants in `plate.ts`: `FOOD_SIZE 170`, `FOOD_CENTER_Y -55`, `BITE_RADIUS 110`, hit box `|dx|≤100, dy∈[-135,55]`. Feeding hides the food until Any finishes eating (`EAT_TOTAL_MS 2500`, exported from `Any.ts`) and blocks drags while it's away. `Room.plate` is an `{x,y}` object (was boolean) and `PLATE_OFFSET_Y` is gone.
- Room coordinates on the new backgrounds (floorY/any.x): sala 1270/1280 (on the rug in front of the sofa), cocina 1285/1280, habitacion 1290/1280 (on the rug). Bed sleep spot `{x:2170,y:1010}` (on the bed). Hotspots: nevera `{x:20,y:230,w:460,h:1150}` (fridge is on the LEFT of kitchen.png), cama `{x:1860,y:760,w:700,h:560}`.
- Food stats: reused v1 values. All **112** v1 foods copied (doc said 92); `kind` mapped: bebidas→bebida, dulces/helados/postres/panes→dulce, especiales→medicina (only stat: +22 salud), rest→comida. hunger/thirst = round(mid of v1 range), happiness per category (bebida 4, dulce 8, lacteos 5, frutas 3, verduras 3, resto 4).
- Stat ids are ASCII: `hambre | sed | felicidad | sueno | salud` (doc wrote "sueño").
- Expression priority: salud<30 enferma · sueno<20 **somnolienta** (new, from the reworked asset) · hambre<30||sed<30 enojada · felicidad<20 triste · felicidad<40 aburrida · else normal.
- Bed tap toggles sleep/awake (`setAsleep(!asleep)`); wake also automatic when sueno≥100 (clock or offline).
- `PER_MIN`/`ASLEEP_PER_MIN` are decay magnitudes (`stat -= rate*min`); negative rate recovers (asleep: sueno −12 → +12/min; felicidad −0.3; salud −0.1).
- HUD (12-26, Kael asked to replace topbar + room nav): **cold vivid palette** (ink `#0f1c3a`, ink-hard `#12234d`, paper `#eef4ff`, accent `#2f6bff`, accent-deep `#1b3fc4`, ice `#9fe8ff`); stat colors hambre `#ff7a2f`, sed `#16a8ff`, felicidad `#ff5fa8`, sueno `#7b6bff`, salud `#1ecf70`. Topbar is a centered pill of 5 ring gauges (viewBox 48, r 20.5, stat-colored fills, icon counter-colored) with the room label pill above and the prev/next circular arrows flanking it. Icons are filled multi-color inline SVG (viewBox 32) with highlights/shading. Fonts self-hosted woff2: Space Grotesk (UI), Bricolage Grotesque (display/labels).
- Step 4 (12-26): room-name label removed; the two arrows flank only the stats pill. Petting is now a **stroke gesture**: press on Any and swipe across (mouse on PC or finger on touch) — every 130 world px traveled inside her bounds = one pet (`petAny`, +2 felicidad, hop); a tap does nothing. Hovering Any on PC sets canvas cursor `pointer`. Keyboard shortcuts (DOM `keydown`, `src/ui/shortcuts.ts`): ←/A = cuarto anterior, →/D = siguiente, E = toggle «Cómo está Any», R = toggle «Refri» (only in cocina), S = dormir/despertar (only in habitacion); ignored with ctrl/meta/alt, repeat, inside input/select/textarea, or when another sheet is open (E/R still work). `neighborRoom(from, delta)` exported from roomNav.
- Debug menu (`src/ui/debugMenu.ts`): toggle with backquote, F9, or `?debug`/`#debug`; sliders/sets per stat, +1 min/+10 min/+1 h, llenar/vaciar, acariciar, dormir/despertar, forced face, room buttons, dar comida (select 112), guardar, reiniciar. Uses `window.dev`.

## STACK AND COMMANDS

Pinned (no `^`): `phaser 3.90.0` · `typescript 7.0.2` · `vite 8.3.8`.

- `npm run dev` — Vite server.
- `npm run check` — `tsc --noEmit`.
- `npm run build` — build to `dist/` (the >500 kB chunk warning is Phaser, normal).

Always run `check` + `build` before committing.

## TREE

```
index.html                      #room-bg (CSS backdrop) + #game (Phaser parent)
src/main.ts                     loadGame → applyOffline → watchAutosave → startClock → mount UI → Phaser.Game → setupDev
src/content/theme.ts            PALETTE, WORLD 2560×1440
src/content/stats.ts            StatId, INITIAL_STATS, STATS (name, color, inline SVG icon, hint, detached)
src/content/foods.ts            FOODS (112), FOODS_BY_ID, FOOD_KINDS, KIND_LABELS, foodTexture(id)
src/content/rooms.ts            RoomId, ROOM_ORDER, ROOMS (floorY, any{x,height}, petting, plate?{x,y}, table?{x,y,width}, bed?{x,y}, hotspots[])
src/core/events.ts              typed event bus on/emit
src/core/state.ts               save `any2_save` v3, setStats clamp, setRoom, setAsleep, watchAutosave
src/core/simulate.ts            PER_MIN, ASLEEP_PER_MIN, decay(), applyOffline(), startClock()
src/core/actions/eating.ts      feedAny(food) / feedById(id)
src/core/actions/petting.ts     petAny() (+2 felicidad)
src/game/config.ts              AUTO, parent 'game', transparent: true, Scale.RESIZE
src/game/scenes/BootScene.ts    preloads ANY_FRAMES + table → scene.start('Room', { roomId: saved })
src/game/scenes/RoomScene.ts    room setup, table image (depth 3), plate (depth 4), hotspots, input routing, fade transitions, syncBackdrop
src/game/entities/Any.ts        ANY_FRAMES, POSES, EAT_TOTAL_MS 2500, expressionFor, class Any (breathing 0.9925/3200 ms, mouth, eat, sleep, shadow)
src/game/systems/camera.ts      fitCamera, worldToScreen, screenToWorld
src/game/systems/pan.ts         touch pan + inertia, clamped
src/game/systems/petting.ts     stroke petting (130 world px per pet) in petting rooms
src/game/systems/plate.ts       FoodPlate = food-only container (drag, BITE_RADIUS 110, FOOD_SIZE 170, hides while Any eats, lazy textures, setPlateFoodById, depth 4)
src/ui/sheet.ts                 generic .sheet overlay
src/ui/topbar.ts                centered stats pill (5 gauges) + room nav
src/ui/roomNav.ts               neighborRoom() + flanking ‹ › arrows (titles = target room)
src/ui/shortcuts.ts             keyboard shortcuts (arrows/A D, E, R, S)
src/ui/statsPanel.ts            «Cómo está Any» (is-low < 30)
src/ui/pantry.ts                «Refri» tabs + grid → setPlateFoodById
src/ui/debugMenu.ts             debug panel over window.dev (backquote / F9 / ?debug)
src/ui/styles/base.css          @font-face + vars (warm) + .room-bg 2560×1440 + 3 background images
src/ui/styles/ui.css            topbar, gauges, sheets, stats rows, pantry
src/ui/styles/debug.css         debug panel (own dark chocolate palette)
src/assets/fonts/               space-grotesk.woff2, bricolage-grotesque.woff2 (self-hosted)
src/assets/backgrounds/         sala.webp, cocina.webp, habitacion.webp (3344×1882 webp q88)
src/dev/console.ts              window.dev
public/assets/any/              9 frames 640×640 alpha + any_durmiendo.webp (v1, 475×475)
public/assets/comida/           112 webp copied from v1
public/assets/backgrounds/      table.webp (1400×682, alpha; source table.png 3548×1774)
design/any_sheet.webp           reference sheet (not shipped)
```

## GOTCHAS

- **Phaser zoom is around the camera center**: `screen = (world - scroll - W/2) * zoom + W/2`. `centerOn(1280, 720)` is correct; hand-setting scroll breaks the centering.
- **CSS backdrop mirrors the camera**: `tx = W/2 - z*(scrollX + W/2)`, `ty = H/2 - z*(scrollY + H/2)`; `transform: translate(tx,ty) scale(z)` with `transform-origin: 0 0`.
- Canvas is transparent (`transparent: true`) so the DOM backdrop shows through.
- Phaser 3.90 `Sprite` has no `setDisplayHeight` → use `setScale`.
- **Any.destroy while the scene shuts down** must not call `sprite.setTexture` (torn-down scene throws and aborts `scene.restart()` → black screen): `destroyed` flag guards + tweens killed only `if (tween.parent)`.
- **Synthetic PointerEvent from page JS is ignored by Phaser**: input tests need CDP `Input.dispatchMouseEvent` / `dispatchTouchEvent` (`/tmp/opencode/any-v2/flow.js <desktop|mobile>`).
- Headless check: `/tmp/opencode/any-v2/lib.js` (CDP helper: `launch({width,height,mobile})` → evaluate/shot/click/drag/touchDrag/tap/key), `flow.js <desktop|mobile>` = full flow, `shots.js` = room screenshots. Headless rendering is slow: wait ~1.5–1.8 s after a room change before screenshotting (fade may still be on).
- Hotspot zones use 10 px tolerance so a tap isn't confused with a drag; pan only starts with `pointer.wasTouch`, never with the mouse.

## STATE

- **12-26 step 6**: removed the plate sprite (food sits directly on the table); feeding makes the food vanish and reappear when Any finishes eating; total eat time 5000→**2500 ms** (open 320, chew every 150); table lowered 1280→**1300** (bottom exactly on the floor, plus soft shadow ellipse), cocina Any floorY 1250→**1285**, plate `{1280,1079}`; food size 210→**170**; breathing subtler/slower (`BREATH_DEPTH 0.9925`, `BREATH_MS 3200`). `check` + `build` verde; flow desktop+mobile verde; verificado por píxel que la comida desaparece durante la masticación (~2.9 s) y vuelve, screenshots cocina desktop/móvil revisados.
- **12-26 step 5**: backgrounds reales (3344×1882, resolución original, webp q88 en `src/assets/backgrounds/`) sustituyen los gradientes CSS; mesa de Kael en la cocina delante de Any (depth 3) con el plato encima (depth 4, `plate {1280,1062}`, mesa bottom 1280, ancho 620); `BITE_RADIUS` 230→130; nuevas posiciones: floorY sala 1270 / cocina 1250 / habitacion 1290, cama `{2170,1010}`, hotspots nevera (izquierda) y cama; paleta cálida chocolate/caramel/crema en base.css, ui.css, debug.css e iconos (stroke `#3d2015`). `check` + `build` verde; flow desktop + mobile todo verde; screenshots revisados (sala/cocina con mesa/plato/habitación/cama/dormida/stats/refri/debug/móvil).
- **12-26 step 4**: removed room label; petting = swipe strokes (130 px) on Any, tap doesn't pet; pointer cursor on hover over Any; shortcuts ←/A →/D E R S. Flows desktop+mobile green (cursor pointer/empty, tap 0 / swipe ~+4, keyD/keyR/keyA/keyE checks). `check` + `build` green.

- **12-26 step 3**: HUD replaced (centered 5-gauge pill, room label above, flanking arrows), cold vivid palette across UI/sheets/rooms, new filled remastered stat icons, display font self-hosted. Debug menu added (backquote/F9/?debug). `check` + `build` green; desktop + mobile flows pass; screenshots reviewed.
- **12-26 step 2**: full documented v2 rebuilt in one go (content, core, actions, game entities/systems/scenes, UI, dev console). `check` + `build` green. Desktop flow 1366×625: rooms/pantry (63 comida)/feed drag/stats/bed toggle/pet/expressions/autoWake/advance OK. Mobile 390×844: touch pan, sheets fit, pantry OK. Local only, no deploy.
- **12-26 step 1**: repo + scaffold + sala CSS + Any idle with breathing + cover camera.
