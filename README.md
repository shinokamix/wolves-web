# wolves-web

Монорепозиторий с фронтендом на BroJS (`apps/web/`) и API на Hono (`apps/api/`).

## Быстрый старт

Нужен Node.js 22.12+. Установи зависимости из корня:

```bash
npm ci
```

При необходимости скопируй `apps/api/.env.example` в `apps/api/.env`.

- Фронт и API вместе: `npm run dev` (фронт на порту `8099`, API на порту `8787`).
- Только фронт: `npm start`.
- Только API: `npm run backend:local`.
- Туннель для API (нужен `cloudflared`): `npm run backend:tunnel`.

## Структура

```text
apps/web/             # BroJS, React 18, TanStack Router, Base UI, Emotion, HTTP-клиент, Vitest
apps/api/             # Hono + TypeScript (@hono/node-server)
scripts/build-web.cjs # сборка фронта и копирование результата в корневой dist/
package.json          # npm workspaces и корневые скрипты (включая контракт Jenkins)
```

Приложения используют npm workspaces и общий корневой `package-lock.json`.
Перед локальным запуском `apps/web` скрипт `prestart` создаёт ссылки на
`@brojs/fire.app` и `@brojs/templates` в `apps/web/node_modules`, где их ищет BroJS.
Общие настройки линтинга, форматирования, TypeScript и Vitest лежат в корне репозитория.

## Проверки и сборка

```bash
npm run check                       # форматирование, lint и типы фронта и API
npm run format                      # автоформатирование фронта и API
npm test                            # тесты фронта и API
npm run build:prod                  # production BroJS-бандл в корневой dist/
npm run build:api                   # сборка API в apps/api/dist/
npm run start --workspace apps/api  # запуск собранного API
```

Команды конкретного приложения можно запускать через `--workspace` (или `--project` для Vitest), например:
`npm test -- --project web`.

## Деплой

### Контракт с Jenkins

Jenkins собирает фронт командами из корня репозитория:

```bash
npm ci --progress=false --loglevel=error --fetch-retries=3
VERSION=main npm run build:prod
test -s dist/index.js
```

### Конфигурация BroJS и API

В админке BroJS задаются:

- навигация `wolves-web.main`: `/wolves-web`;
- конфигурация `wolves-web.agent`: базовый URL API (без завершающего `/api`).

В `apps/api/.env` задаётся `FRONTEND_URL` с адресом фронтенда (используется для CORS).
Базовый healthcheck API: `GET /health`.
