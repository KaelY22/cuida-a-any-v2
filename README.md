# Cuida a Any v2

Any's virtual pet, rewritten from scratch with Phaser 3 + TypeScript + Vite.
Play at https://cuida-a-any.pages.dev

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run check` | TypeScript typecheck |
| `npm test` | Unit + asset integrity tests (Vitest) |
| `npm run smoke` | Headless browser E2E against `http://localhost:4173/` (or pass a URL) |
| `npm run build` | Production build to `dist/` (includes the service worker) |
| `npm run preview` | Serves `dist/` locally for `npm run smoke` |
| `npm run icons` | Regenerates PWA icons from `public/assets/any/any_normal.webp` (needs ffmpeg) |
| `npm run deploy` | `wrangler pages deploy dist --project-name cuida-a-any` |

Debug menu: `Ctrl+Alt+Shift+Backquote` in production builds; backquote or F9 in dev.
Saves live in `localStorage` (`any2_save`, v5); sound, export/import and the Background list are in the settings gear.

Roadmap and decisions: [PLAN.md](PLAN.md). Architecture and working memory: [AGENTS.md](AGENTS.md).
