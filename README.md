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
| `npm test` | Typecheck + unit + asset integrity + headless smoke |
| `npm run build` | Production build to `dist/` |
| `npm run deploy` | `wrangler pages deploy dist --project-name cuida-a-any` |

Demo/debug menu: `Ctrl+Alt+Shift+Backquote` in production builds, backquote or F9 in dev.

Roadmap and decisions: [PLAN.md](PLAN.md). Architecture and working memory: [AGENTS.md](AGENTS.md).
