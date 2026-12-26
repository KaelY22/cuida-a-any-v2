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
- No wardrobe / no `outfit`.
- Backgrounds: plain CSS for now, elaborate versions later.
- Food stats: reuse v1 values for now.

## STACK AND COMMANDS

Pinned (no `^`): `phaser 3.90.0` · `typescript 7.0.2` · `vite 8.3.8`.

- `npm run dev` — Vite server.
- `npm run check` — `tsc --noEmit`.
- `npm run build` — build to `dist/` (the >500 kB chunk warning is Phaser, normal).

Always run `check` + `build` before committing.

## TREE

```
index.html                 #room-bg (CSS backdrop) + #game (Phaser parent)
src/main.ts                new Phaser.Game(gameConfig)
src/content/theme.ts       PALETTE, WORLD 2560×1440
src/content/rooms.ts       RoomId 'sala', ROOM_ORDER, ROOMS (floorY, any{x,height}, petting, hotspots)
src/game/config.ts         AUTO, parent 'game', transparent: true, Scale.RESIZE
src/game/scenes/BootScene  preloads ANY_FRAMES → scene.start('Room', { roomId })
src/game/scenes/RoomScene  sets #room-bg class, fitCamera, new Any, syncBackdrop on resize
src/game/entities/Any.ts   ANY_FRAMES, class Any (sprite + shadow + breathing + setExpression)
src/game/systems/camera.ts fitCamera (cover zoom)
src/ui/styles/base.css     .room-bg 2560×1440 transform-origin 0 0, .room-bg--sala gradients
public/assets/any/         any_*.webp 640×640 alpha + any_durmiendo.webp (v1)
design/any_sheet.webp      reference sheet (not shipped)
```

## GOTCHAS

- **Phaser zoom is around the camera center**: `screen = (world - scroll - W/2) * zoom + W/2`. `centerOn(1280, 720)` is correct; hand-setting scroll breaks the centering.
- **CSS backdrop mirrors the camera**: `tx = W/2 - z*(scrollX + W/2)`, `ty = H/2 - z*(scrollY + H/2)`; `transform: translate(tx,ty) scale(z)` with `transform-origin: 0 0`.
- Canvas is transparent (`transparent: true`) so the DOM backdrop shows through.
- Phaser 3.90 `Sprite` has no `setDisplayHeight` → use `setScale`.
- Headless check: `/tmp/opencode/any-v2/cdp.js <url> <jsExpr> <shot.png> [WxH]` (ungoogled chromium + CDP; sets viewport via Emulation, since headless window height ≠ viewport).

## STATE

- **12-26 step 1**: repo + scaffold + sala CSS + Any idle with breathing + cover camera. Verified 1366×625 and 390×844.
