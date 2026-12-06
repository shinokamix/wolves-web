# AGENTS.md

Verify from repo root: `npm run check` (plus `VERSION=main npm run build:prod && test -s dist/index.js && npm run build:api` when touching configs, deps, or build scripts).

## Constraints (Do Not Break)

- **Architecture:** follow [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (`apps/web`: FSD-lite `app → pages → features → shared`, code-based `@tanstack/react-router`; `apps/api`: Hono vertical slices `modules/* → core`).
- **Design & UI:** follow [docs/DESIGN.md](docs/DESIGN.md) and compose screens from `apps/web/src/shared/ui/`.
- **Simplicity:** keep changes minimal and direct for the current task (KISS/YAGNI over premature DRY); avoid speculative abstractions, fallback layers, or extracting code to `shared/`/`core/` before there are real repeated consumers.
- **Tests:** do not write or add any tests for now (unit, integration, or e2e) unless explicitly requested.
- **Jenkins contract:** root `npm ci` + `VERSION=main npm run build:prod` must emit a non-empty root `dist/index.js` (`scripts/build-web.cjs`).
- **BroJS (`apps/web`):** do not change `jsx: "react"`, `"type": "commonjs"`, or `apps/web/scripts/link-brojs-dev-deps.cjs`. BroJS compiles via Babel (`exclude: /node_modules/`, `.ts`/`.tsx` only, classic JSX runtime — style with `@emotion/styled`, not the Emotion `css` JSX prop).
- **Web config & secrets:** read runtime URLs/flags in `apps/web` via `@brojs/cli`; keep secrets/LLM keys strictly in `apps/api` env vars.
- **Repo rules:** shared devDependencies live in root `package.json`; use Conventional Commits in English.
