# wolves-web

Приложение для анализа финансовых отчётов Wildberries.

```bash
npm ci              # установить зависимости
npm run dev         # запустить фронт, API и БД
npm run db:stop     # остановить БД
npm run check       # проверить форматирование, линт и типы
npm run build:prod  # собрать фронт
npm run build:api   # собрать API
```

Для AI-аналитика задайте `LLM_API_KEY` в `apps/api/.env` — ключ авторизации GigaChat без префикса `Basic`.

Для синхронизации подключите в настройках базовый токен WB «Финансы» с правами «Только чтение». В обзоре выберите до 12 завершённых недель по Москве. После первой страницы появятся предварительные суммы. API продолжит загрузку в фоне и обновит отчёты только после ответа `204` от WB. Между запросами базового токена — 12 часов.

`npm run dev` применяет схему PostgreSQL автоматически. При отдельном запуске API сначала выполните `npm run db:push --workspace apps/api` и сохраняйте один и тот же `WB_TOKEN_KEY` между перезапусками.

## Деплой

Jenkins собирает фронт командой `VERSION=main npm run build:prod` и публикует корневой `dist/` в BroJS. GitHub Actions проверяет сборки фронта и API.

API запускается отдельно с PostgreSQL. Задайте `DATABASE_URL`, `FRONTEND_URL` с адресом стенда, публичный `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` и постоянный `WB_TOKEN_KEY`. Примените схему командой `npm run db:push --workspace apps/api`, соберите API через `npm run build:api` и запустите `NODE_ENV=production npm run start --workspace apps/api`.

В конфигурации BroJS укажите `wolves-web.agent` с публичным HTTPS-адресом API или путём прокси, например `/wolves-api`. Указывайте базовый адрес, к которому фронт добавит `/api/...`. При пустом значении запросы идут на домен фронта по `/api/...`. Проверьте `/health` по базовому адресу API, а затем вход на стенде.
