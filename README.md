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
