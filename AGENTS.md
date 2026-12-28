# CUIDA A ANY v2

Any's virtual pet, from-scratch rewrite (Phaser 3 + TS strict + Vite). Public repo `KaelY22/cuida-a-any-v2`.
**Deployed on Cloudflare Pages**: reuses the v1 Pages project `cuida-a-any` → https://cuida-a-any.pages.dev (production branch `main`, deploy with `wrangler pages deploy dist --project-name cuida-a-any`; no Worker/Functions/D1). Still beta. v1 (`KaelY22/cuida-a-any`, archived) is asset source and reference only, no v1 code.

## RULES

- **Step by step**: Kael sets the pace; build only what he asks for; every detail matters.
- **Never view the food sprites** (Kael's rule). They are copied from v1 verbatim.
- No comments in code.

## DESIGN

Full spec: `~/Proyectos/config/docs/cuida-any-v2.md` (global config repo). Corrections to it (12-26):

- `any_somnolienta.webp` (formerly `any_sleep`) is the **sleepy expression** (low sueño), not the sleeping state. Sleeping reuses v1's `any_durmiendo.webp` (475×475).
- No wardrobe / no `outfit` (save v3 without `outfit`).
- **Step 5 (12-26)**: real illustrated backgrounds (Kael's: `sala`=livingroom, `cocina`=kitchen, `habitacion`=room) 3344×1882 kept at original resolution as webp q88 in `src/assets/backgrounds/`; `.room-bg--*` = `background: url(...) center / 2560px 1440px`. Palette retuned to the backgrounds: warm chocolate/caramel/cream (`--ink #3d2015`, `--ink-hard #2f160d`, `--paper #fff2e0`, `--paper-hi #fffaf3`, `--accent #e0834d`, `--accent-deep #a24e24`, `--ice #ffd8b4`, `--line rgba(61,32,21,.16)`, body bg `#2b160e`); stat colors unchanged (vivid on warm); icons stroke `#3d2015`; debug panel retinted dark chocolate.
- Kitchen: Kael's `table.png` (cookie table, alpha) trimmed + resized to 1400×682 → `public/assets/backgrounds/table.webp`; placed in `ROOMS.cocina.table {x:1280,y:1310,width:620}` (image origin bottom-center, display height = width × 682/1400, depth **3** above Any depth 2) so Any sits behind it; grounded with a soft ellipse shadow (`table.x`, `table.y - 8`, w×0.76 × w×0.12, `0x3a2418` α .16, depth 1). **No plate sprite** (step 6): the food image floats on the tabletop at `ROOMS.cocina.plate {x:1280,y:1089}` (depth 4). Food constants in `plate.ts`: `FOOD_SIZE 145`, `FOOD_CENTER_Y -55`, `BITE_RADIUS 100`, hit box `|dx|≤88, dy∈[-120,45]`. Feeding hides the food until Any finishes eating (`EAT_TOTAL_MS 2500`, exported from `Any.ts`) and blocks drags while it's away. `Room.plate` is an `{x,y}` object (was boolean) and `PLATE_OFFSET_Y` is gone.
- **Step 7 (12-27, scene rework)**: new illustrated backgrounds replace all old ones, day/night variant each (`sala|cocina|habitacion|vestidor|bano` × `dia|noche`, webp q90 1672×941 from Kael's PNGs; old sala/cocina/habitacion webp deleted). `vestidor-noche.webp` is Kael's real `dressingroom-night.png` (added 12-27). Day/night rule (`src/core/daynight.ts`): local hour 07:00–19:00 = día, else noche, always applied every 15 s via `watchDayPhase` + `backdropClassName`; backdrop classes `.room-bg--<room> .room-bg--<day|night>`. Two new rooms: **vestidor** (wardrobe hotspot `armario` opens sheet) and **bano** (soap + mini shower drag interactions). Coords (floorY/any.x): sala 1270/1280, cocina 1298/1280 (Any+table lowered 10–13 px), habitacion 1290/1220, vestidor 1300/1120, bano 1290/1280. Hotspots: nevera `{x:1695,y:55,w:425,h:1185}` on the RIGHT of kitchen.png, cama `{x:1870,y:640,w:670,h:650}`, armario `{x:1310,y:60,w:995,h:1140}` (clears Any's right edge at ~1298), bed sleep spot `{x:2220,y:1220}`. **Sleeping is only rendered/restored in habitacion** (`RoomScene`); in any other room a sleeping Any is not rendered at all (`Any.setHidden(true)` hides sprite+shadow, `containsPoint` false, bathroom suds no-op); `any:slept` outside habitacion toggles hidden by state. New stat **limpieza** (0 sucio → 100 limpio, initial 100, `PER_MIN` 0.4, `ASLEEP_PER_MIN` 0.1, teal `#17bfae`, no own expression frame yet); topbar now 6 gauges (fits 320 px wide). **Bathroom interactions** (`src/game/systems/bathroom.ts`): sprites `soap`/`shower` from `public/assets/bath/` (Pou sprites recolored warm, step 9). Tap soap spawns 20 suds bubbles at once; dragging soap over Any spawns them progressively near the pointer every 45 ms (max 20); drag shower over Any → water drops + bubbles fall one by one every 130 ms, each +5 limpieza (clean → all remaining drop). Shower drag isn't pan; pan only elsewhere. Wardrobe sheet data `src/content/outfits.ts` `OUTFITS = []` (empty by spec), `closet__item` buttons ready for future outfits; `openWardrobe` via hotspot only. Fridge + wardrobe interiors redesigned by diseniador (`src/ui/pantry.ts`, `src/ui/wardrobe.ts`, `src/ui/styles/interiors.css`, all styles there, none in `ui.css`): fridge = cream enamel shell, recessed ivory cavity with cold ceiling-lamp glow, coral-magnet close, 4 category magnets (icon squares mobile / pills desktop, kind-colored active), glass shelves as repeating row background aligned to fixed `grid-auto-rows: 132px` (4 cols desktop ≥720 with 3 glass door bins + SVG condiments each side; 3 cols at 390/320), foods as label tickets, mint crisper drawer; vertical scroll only in `.food-grid` so header/close stay put. Closet = wood carcass with cornice header, mirror sliver/hinges on right, plank back, loft shelf (folded cloths, hatbox, cat plush), brass rod + 2 hangers, empty state as hanging kraft tag with peeking cat (`.closet__empty-title`/`-hint`), shoebox/lavender box on floor, fixed height (`min(76vh,560px)` desktop / `min(78vh,610px)` mobile); `.closet__item` styles ready, `.closet__items--filled` scrolls. Verified 1366×625, 390×844, 320×640; 112 foods.
- Food stats: reused v1 values. All **112** v1 foods copied (doc said 92); `kind` mapped: bebidas→bebida, dulces/helados/postres/panes→dulce, especiales→medicina (only stat: +22 salud), rest→comida. hunger/thirst = round(mid of v1 range), happiness per category (bebida 4, dulce 8, lacteos 5, frutas 3, verduras 3, resto 4).
- Stat ids are ASCII: `hambre | sed | felicidad | sueno | limpieza | salud` (doc wrote "sueño").
- Expression priority: salud<30 enferma · sueno<20 **somnolienta** (new, from the reworked asset) · hambre<30||sed<30 enojada · felicidad<20 triste · felicidad<40 aburrida · else normal.
- Bed tap toggles sleep/awake (`setAsleep(!asleep)`); wake also automatic when sueno≥100 (clock or offline).
- `PER_MIN`/`ASLEEP_PER_MIN` are decay magnitudes (`stat -= rate*min`); negative rate recovers (asleep: sueno −12 → +12/min; felicidad −0.3; salud −0.1).
- HUD (12-26, Kael asked to replace topbar + room nav): **cold vivid palette** (ink `#0f1c3a`, ink-hard `#12234d`, paper `#eef4ff`, accent `#2f6bff`, accent-deep `#1b3fc4`, ice `#9fe8ff`); stat colors hambre `#ff7a2f`, sed `#16a8ff`, felicidad `#ff5fa8`, sueno `#7b6bff`, limpieza `#17bfae`, salud `#1ecf70`. Topbar is a centered pill of 6 ring gauges (viewBox 48, r 20.5, stat-colored fills, icon counter-colored) with the prev/next circular arrows flanking it; at 320 px the pill is 208 px wide and fits. Icons are filled multi-color inline SVG (viewBox 32) with highlights/shading. Fonts self-hosted woff2: Space Grotesk (UI), Bricolage Grotesque (display/labels).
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
src/content/rooms.ts            RoomId, ROOM_ORDER, ROOMS (floorY, any{x,height}, petting, plate?{x,y}, table?{x,y,width}, bed?{x,y}, bath?{soap,shower}, hotspots[])
src/content/outfits.ts          Outfit, OUTFITS = [] (empty by spec; wardrobe ready)
src/core/daynight.ts            dayPhase(), backdropClassName(), watchDayPhase() (07–19 día, always)
src/core/events.ts              typed event bus on/emit
src/core/state.ts               save `any2_save` v3 (+ fullUntil holds), FULL_HOLD_MS 5 min, setStats (sets/clears stats at 100 hold), setRoom, setAsleep, watchAutosave
src/core/simulate.ts            PER_MIN, ASLEEP_PER_MIN (incl. limpieza), decay(), applyOffline(), startClock()
src/core/actions/eating.ts      feedAny(food) / feedById(id)
src/core/actions/petting.ts     petAny() (+2 felicidad)
src/game/config.ts              AUTO, parent 'game', transparent: true, Scale.RESIZE
src/game/audio.ts               SFX manifest (ogg/mp3 files in public/assets/audio) + sfxUrl()
src/game/scenes/BootScene.ts    preloads ANY_FRAMES + table + soap/shower + SFX → scene.start('Room', { roomId: saved })
src/game/scenes/RoomScene.ts    room setup, table image (depth 3), plate (depth 4), hotspots, input routing, fade transitions, syncBackdrop
src/game/entities/Any.ts        ANY_FRAMES, POSES, EAT_TOTAL_MS 2500, expressionFor, class Any (breathing 0.9925/3200 ms, mouth, eat, sleep, shadow)
src/game/systems/camera.ts      fitCamera, worldToScreen, screenToWorld
src/game/systems/pan.ts         touch pan + inertia, clamped
src/game/systems/petting.ts     stroke petting (130 world px per pet) in petting rooms
src/game/systems/bathroom.ts    Bathroom: soap + mini shower drag, suds bubbles, drops, +5 limpieza/bubble
src/game/systems/plate.ts       FoodPlate = food-only container (drag, BITE_RADIUS 100, FOOD_SIZE 145, hides while Any eats, lazy textures, setPlateFoodById, depth 4)
src/ui/sheet.ts                 generic .sheet overlay
src/ui/topbar.ts                centered stats pill (6 gauges) + room nav
src/ui/roomNav.ts               neighborRoom() + flanking ‹ › arrows (titles = target room)
src/ui/shortcuts.ts             keyboard shortcuts (arrows/A D, E, R, S)
src/ui/statsPanel.ts            «Cómo está Any» (is-low < 30)
src/ui/pantry.ts                «Refri» realistic interior sheet → setPlateFoodById
src/ui/wardrobe.ts              «Armario» closet sheet; renders OUTFITS or empty state
src/ui/debugMenu.ts             debug panel over window.dev (backquote / F9 / ?debug)
src/ui/styles/base.css          @font-face + vars (warm) + .room-bg 2560×1440 + 10 background images (5 rooms × día/noche)
src/ui/styles/ui.css            topbar, gauges, sheets, stats rows, pantry
src/ui/styles/interiors.css     fridge + wardrobe interior styles (redesigned sheets)
src/ui/styles/debug.css         debug panel (own dark chocolate palette)
src/assets/fonts/               space-grotesk.woff2, bricolage-grotesque.woff2 (self-hosted)
src/assets/backgrounds/         {sala,cocina,habitacion,vestidor,bano}-{dia,noche}.webp (1672×941 webp q90)
src/dev/console.ts              window.dev
public/assets/any/              9 frames 640×640 alpha + any_durmiendo.webp (v1, 475×475)
public/assets/comida/           112 webp copied from v1
public/assets/backgrounds/      table.webp (1400×682, alpha; source table.png 3548×1774)
public/assets/bath/             jabon.webp (Pou soap recolored warm, 224×183), regadera.webp (Pou shower recolored warm, 141×225)
public/assets/audio/            SFX from Pou APK: click, naa22 (mouth open), eat_3 (chewing), a7777 (finish drink), a7a7e7e7e7e/a7e7e7e (petting), no (refuse)
design/any_sheet.webp           reference sheet (not shipped)
```

## GOTCHAS

- **Phaser zoom is around the camera center**: `screen = (world - scroll - W/2) * zoom + W/2`. `centerOn(1280, 720)` is correct; hand-setting scroll breaks the centering.
- **CSS backdrop mirrors the camera**: `tx = W/2 - z*(scrollX + W/2)`, `ty = H/2 - z*(scrollY + H/2)`; `transform: translate(tx,ty) scale(z)` with `transform-origin: 0 0`.
- Canvas is transparent (`transparent: true`) so the DOM backdrop shows through.
- Phaser 3.90 `Sprite` has no `setDisplayHeight` → use `setScale`.
- **Any.destroy while the scene shuts down** must not call `sprite.setTexture` (torn-down scene throws and aborts `scene.restart()` → black screen): `destroyed` flag guards + tweens killed only `if (tween.parent)`.
- **Synthetic PointerEvent from page JS is ignored by Phaser**: input tests need CDP `Input.dispatchMouseEvent` / `dispatchTouchEvent` (`/tmp/opencode/any-v3/lib.js` + `test.js <desktop|mobile>`, earlier helper in `/tmp/opencode/any-v2/`).
- Headless check: `/tmp/opencode/any-v3/lib.js` (CDP helper: `launch({width,height,mobile,fakeHour})` → evaluate/screenshot/click/drag/touchDrag/tap/key), `test.js <desktop|mobile>` = full v3 flow (sleep bug, sheets, bath, night); `shots.js <desktop|mobile>` = room screenshots. Headless rendering is slow: wait ~1.5–1.8 s after a room change before screenshotting (fade may still be on). Background `fakeHour` checks day/night.
- **Visible world crop**: with `fitCamera` zoom = max(W/2560, H/1440) around center (1280,720), 1366×625 shows world y ≈ 134–1306; mobile 390×844 shows world x ≈ 948–1612 (y all). Keep any.x/table centered near 1280 so mobile fits, and floors/objects at y ≤ ~1290–1310 so they aren't cut on wide-short desktop. 320×640: all x≈1150–1410.
- **Sleep**: only `habitacion` applies sleeping visuals (`RoomScene.create` + `any:slept` handler); switching to any other room hides Any entirely while `asleep` (state persists, no sprite/shadow, no interaction). Leaving bathroom destroys `Bathroom` (bubbles/drops/tweens cleaned).
- Hotspot zones use 10 px tolerance so a tap isn't confused with a drag; pan only starts with `pointer.wasTouch`, never with the mouse. In `bano`, bathroom objects intercept pointerdown before plate/petting/pan; pointermove/up route to Bathroom while dragging.

## STATE

- **12-28 step 9 (sprites reales del baño)**: reemplazados los placeholders `public/assets/temp/` (borrado) por sprites de Pou recoloreados a la paleta cálida: jabón = `soaps/200/red.png` (barra redondeada, 224×183 trimmed) y regadera = `showers/100/red.png` (141×225) en `public/assets/bath/{jabon,regadera}.webp`; recoloreo por LUT de luminancia red→crema/caramel (`#2f160d`→`#a24e24`→`#ffd8b4`→`#fff2e0`), con la cara gris de la regadera mapeada aparte para conservar los puntos (`#ffe7ce` / `#ac582a`); `BootScene` carga `assets/bath/`. `bathroom.ts`: jabón display 160×131 origin (0.5,1), hitbox `SOAP_HALF {68,60}` / `SOAP_OFFSET_Y -66`; regadera display 138×220 origin (0.5,1), hitbox `SHOWER_HALF {62,100}` / `SHOWER_OFFSET_Y -110`; gotas salen de la cara de la regadera (`SHOWER_HEAD_X 18`, `SHOWER_HEAD_Y -142`). `rooms.ts` bano: jabón `{x:1035,y:1288}` (corrido 25 px a la derecha para caber en el crop móvil x≥948), regadera `{x:1530,y:1288}`. Burbujas progresivas (mismo 12-28): al arrastrar el jabón sobre Any se crean de una en una cada 45 ms (`SOAP_SUDS_MS`, `soapAccum`, `addSudsAt` con jitter y clamp al bounds) hasta 20; al soltar ya no se aplican todas de golpe (`pointerUp` solo llama `applySuds()` si fue tap `!moved`, que sigue llenando las 20 de una vez); tocando el jabón sin arrastrar sigue funcionando igual. Verificado headless 1366×625 + 390×844 (sprites completos en ambos) y drag real de jabón (burbujas visibles durante el drag, antes de soltar) + regadera sobre Any (burbujas caen, limpieza +5 c/u). `check` + `build` verdes; sin deploy.
- **12-28 step 8 (audio SFX, from Pou APK)**: SFX del APK de Pou (`~/Descargas/pou-decompiled`, `me.pou.app` 1.4.155; Kael escuchó todo en `~/Escritorio/pou-audios/` y dio significados). `public/assets/audio/` = click.ogg, naa22.mp3 (abre la boca), eat_3.ogg (masticar), a7a7e7e7e7e.ogg/a7e7e7e.mp3 (caricias); manifest en `src/game/audio.ts` (`click`, `naa`, `eat`, `pet_1`, `pet_2`), precargados en `BootScene`. Hooks: `Any.playNaa` con cooldown 350 ms en `openMouth(true)` y al abrir boca en `playEat`; `eat_3` al empezar a masticar (`EAT_OPEN_MS` 320) y `EAT_TOTAL_MS` = 320 + 1541 ms (duración exacta del audio → comida visible 1861 ms); `Any.react` toca `pet_1`/`pet_2` random con cooldown 600 ms; `click` en hotspots y cambio de cuarto (`RoomScene`). Baño quedó mudo: `squish` es pedo/caca y `water_splash` es salto a piscina (no ducha), loop de agua eliminado. Regla de barras llenas (`feedAny` → `FeedResult` 'ate' | 'refused'): si la barra principal está al 100 (hambre para comida/dulce, sed para bebida, comparando `Math.round(valor) >= 100` porque el decaimiento deja 99.x y la UI lo redondea a 100) rechaza la comida sin consumirla ni ocultarla; además entre 90 y 100 hay 15% de probabilidad (`NEAR_FULL_REFUSE_CHANCE`) de rechazarla igual. Rechazo: `any:refused` → `Any.refuse` abre la boca (`naa22`, cooldown 350 ms), 260 ms después suena `no` y cierra la boca a los 500 ms. Medicina solo aplica la regla de barra llena: si salud está al 100 (`Math.round(salud) >= 100`) también rechaza con `naa22` → `no`; sin probabilidad 90–100. Barras al 100 se mantienen llenas 5 min sin decaer (`FULL_HOLD_MS` en `state.ts`, timestamps por stat en `state.fullUntil`, persistidos en el save y respetados por `decay()` offline/clock). Líquidos (`kind === 'bebida'`): al terminar de comer/tomar (`EAT_TOTAL_MS`) suena `a7777` (`drink`), solo para bebidas. Significados de Kael: a2mmn "hmm?" sin uso claro; buy compra; ball/ball2 pelota; coin moneda; engine auto; explosion confeti; game_over; glass_break1/2; pitch1-4 "wii" tierno; potion/sparkle1/2/success logros; warning advertencia. Músicas solo para minijuegos (no van en la mascota). `check` + `build` verdes; sin audio en headless. Pendiente: sonido de jabón/ducha si Kael elige, mute, mascotas, logros/iconos. Inventario Pou: 104 foods (ya usados), 6 mascotas × 4 partes, 261 badges, 13 music tracks + 28 SFX restantes, 185 outfits/76 hats (para cuerpo redondo de Pou, no sirven para Any), escenas 1080×290/wallpapers 675×585 (no sirven), Pou.ttf.
- **12-27 step 7 (v3 scene rework, deployed)**: backgrounds all replaced (día/noche, real `dressingroom-night.png` in `vestidor-noche`); rooms vestidor + bano; kitchen fridge hotspot moved right, food 145, Any/table lowered; sleep bug fixed (sleeping Any is hidden in every room except habitacion); wardrobe hotspot `armario` `{1310,60,995,1140}` + empty closet (OUTFITS empty); limpieza stat + bath soap/shower interactions with temp sprites. Fridge + closet interiors fully redesigned by diseniador (see DESIGN step 7). Revisor audit applied: soap/shower hit boxes centered on visible art (`SOAP_OFFSET_Y -38` / `SHOWER_OFFSET_Y -17`), `returnHome` kills prior tween and only nulls if still current, armario hotspot clears Any, short-viewport (`max-height: 480px`) closet rules. **Deployed 12-27 to existing Pages project `cuida-a-any`** (production `main`, deployment `75a6080c-46dd-4b6c-8a55-f84670be2eed`, https://cuida-a-any.pages.dev, 141 assets; no new Cloudflare project). **Pending optional**: wardrobe `aria-pressed`/focus retention when outfits arrive. `check`/build green; desktop+mobile headless flows OK; night forced OK; 320×640 + 1366×625 + 390×844 verified; 112 foods.
- **12-26 step 6**: removed the plate sprite (food sits directly on the table); feeding makes the food vanish and reappear when Any finishes eating; total eat time 5000→**2500 ms** (open 320, chew every 150); table lowered 1280→**1300** (bottom exactly on the floor, plus soft shadow ellipse), cocina Any floorY 1250→**1285**, plate `{1280,1079}`; food size 210→**170**; breathing subtler/slower (`BREATH_DEPTH 0.9925`, `BREATH_MS 3200`). `check` + `build` verde; flow desktop+mobile verde; verificado por píxel que la comida desaparece durante la masticación (~2.9 s) y vuelve, screenshots cocina desktop/móvil revisados.
- **12-26 step 5**: backgrounds reales (3344×1882, resolución original, webp q88 en `src/assets/backgrounds/`) sustituyen los gradientes CSS; mesa de Kael en la cocina delante de Any (depth 3) con el plato encima (depth 4, `plate {1280,1062}`, mesa bottom 1280, ancho 620); `BITE_RADIUS` 230→130; nuevas posiciones: floorY sala 1270 / cocina 1250 / habitacion 1290, cama `{2170,1010}`, hotspots nevera (izquierda) y cama; paleta cálida chocolate/caramel/crema en base.css, ui.css, debug.css e iconos (stroke `#3d2015`). `check` + `build` verde; flow desktop + mobile todo verde; screenshots revisados (sala/cocina con mesa/plato/habitación/cama/dormida/stats/refri/debug/móvil).
- **12-26 step 4**: removed room label; petting = swipe strokes (130 px) on Any, tap doesn't pet; pointer cursor on hover over Any; shortcuts ←/A →/D E R S. Flows desktop+mobile green (cursor pointer/empty, tap 0 / swipe ~+4, keyD/keyR/keyA/keyE checks). `check` + `build` green.

- **12-26 step 3**: HUD replaced (centered 5-gauge pill, room label above, flanking arrows), cold vivid palette across UI/sheets/rooms, new filled remastered stat icons, display font self-hosted. Debug menu added (backquote/F9/?debug). `check` + `build` green; desktop + mobile flows pass; screenshots reviewed.
- **12-26 step 2**: full documented v2 rebuilt in one go (content, core, actions, game entities/systems/scenes, UI, dev console). `check` + `build` green. Desktop flow 1366×625: rooms/pantry (63 comida)/feed drag/stats/bed toggle/pet/expressions/autoWake/advance OK. Mobile 390×844: touch pan, sheets fit, pantry OK. Local only, no deploy.
- **12-26 step 1**: repo + scaffold + sala CSS + Any idle with breathing + cover camera.
