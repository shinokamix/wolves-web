# Architecture

## Monorepo Boundary

- `apps/web` and `apps/api` communicate only over HTTP under `/api/<module>` (`GET /health` is the healthcheck). Do not add `packages/*` workspace packages; keep types in sync via `npm run api:types` (OpenAPI → `apps/web/src/shared/api/schema.d.ts`).
- BroJS flags are not permissions. `apps/api` enforces entitlements and limits. `wb-mock` is a development-only data source preference. `ai-agent-charts` advertises chart support via `charts` in the agent request.

## Web (`apps/web/src`) — FSD-lite

Imports flow strictly top-down: `app → pages → features → shared`.

```text
apps/web/src/
├── index.tsx                 # BroJS mount/unmount + StrictMode
├── app/
│   ├── app.tsx               # App lifecycle (providers, router mount + history.destroy)
│   └── router.tsx            # Code-based @tanstack/react-router tree
├── pages/                    # Thin screens composing features/ and shared/
├── features/<name>/          # Isolated business features
│   ├── api/                  # Feature HTTP calls & query hooks
│   ├── model/                # Feature types & local logic
│   ├── ui/                   # Feature components (Base UI + @emotion/styled)
│   └── index.ts              # Public API (only external entry point)
└── shared/
    ├── api/                  # Typed openapi-fetch client & generated schema.d.ts
    ├── config/               # Sole module calling @brojs/cli
    ├── ui/                   # Shared UI primitives & theme tokens
    └── lib/                  # Pure utilities
```

- **No cross-feature imports:** compose multiple features in `pages/`; move shared code to `shared/`.
- **Public API:** outside a feature, import only from `@/features/<name>` (`index.ts`).
- **Segments:** inside a feature, `ui/` may import `api/` and `model/`, while `api/` and `model/` never import `ui/`. Inside `shared/`, `ui/` never imports `api/` or `config/`, `api/` may import `config/` and `lib/`, and `lib/` imports none of the other segments.
- **Routing:** code-based `@tanstack/react-router` (`createRoute` in `app/router.tsx`, never `createFileRoute`). Global `declare module '@tanstack/react-router'` types `<Link>`/`useNavigate` everywhere without importing `app/`.
- **Config:** keep all `@brojs/cli` calls inside `shared/config/`. `features.json` defines local BroJS defaults and the typed keys of `isFeatureEnabled(name)`. Runtime values always come from BroJS.
- **Data:** use `@tanstack/react-query` for server state; use `zustand` only for shared client state.

## API (`apps/api/src`) — Vertical Slices

Imports flow: `index.ts / app.ts → modules/* → core`.

```text
apps/api/src/
├── index.ts                  # Node server bootstrap
├── app.ts                    # createApp(deps): CORS, CSRF, /health, app.route('/api/...')
├── core/                     # Shared infrastructure: env, http, middleware
└── modules/<name>/           # Vertical domain slices
    ├── <name>.schema.ts      # Request/response Zod schemas
    ├── <name>.routes.ts      # Hono sub-router with inline handlers & validation
    ├── <name>.service.ts     # Domain logic
    ├── tools/                # Agent tool adapters, grouped by domain
    └── index.ts              # Public module exports
```

- **Minimal slice:** start with `*.routes.ts` + `*.schema.ts`; add `*.service.ts`, `graph/`, or `index.ts` only when they own distinct logic.
- **Hono style:** define routes with `@hono/zod-openapi` (`createRouter()` from `core/http.ts` + `createRoute` + inline handlers in `*.routes.ts`, no detached controllers). After changing API routes or schemas, run `npm run api:types`.
- **Isolation:** `core/` never imports `modules/`; modules never import `app.ts`/`index.ts` or internals of another module.
- **DI & ESM:** pass external dependencies (LLM/agent, storage) into `createApp(deps)` with defaults; use `.js` extensions on relative imports (`NodeNext`).

## Wildberries and agent tools

- `shops` resolves the authenticated shop and provides a request-scoped `WbClient`. `modules/wb` accepts `X-WB-Mock: true` only outside production. Reject mismatched stored credentials. Never expose credentials in API responses or model context.
- `analytics` owns periods, comparisons and money calculations in kopecks. HTTP routes and agent tools call the same service. Missing comparison data is not zero.
- `agent/tools` validates inputs, calls typed methods, and checks structured results before serializing them for the model. Register optional tools only when the client provides their methods. Never fall back to fixtures for a missing live method.
- To enable an existing tool for live data, implement its `WbClient` method in `modules/wb` and expose it for eligible connections. No frontend or agent changes are needed.
