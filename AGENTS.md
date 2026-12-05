# AGENTS.md

Verify from repo root: `npm run check && npm test` (plus `VERSION=main npm run build:prod && test -s dist/index.js && npm run build:api` when touching configs, deps, or build scripts).

## Constraints (Do Not Break)

- **Jenkins contract:** root `npm ci` + `VERSION=main npm run build:prod` must emit a non-empty root `dist/index.js` (`scripts/build-web.cjs`).
- **BroJS (`apps/web`):** do not change `jsx: "react"`, `"type": "commonjs"`, `apps/web/scripts/link-brojs-dev-deps.cjs`, or enable `noUncheckedSideEffectImports` (Tailwind writes gitignored `apps/web/src/generated/styles.css`). BroJS compiles via Babel (`exclude: /node_modules/`, `.ts`/`.tsx` only).
- **Web config & secrets:** read runtime URLs/flags in `apps/web` via `@brojs/cli`; keep secrets/LLM keys strictly in `apps/api` env vars.
- **Repo rules:** shared devDependencies live in root `package.json`; use Conventional Commits in English.
