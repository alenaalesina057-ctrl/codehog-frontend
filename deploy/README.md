# Frontend deploy и CI/CD

Frontend — независимые статические файлы. Python и backend-код для его публикации не нужны.
Локальная разработка использует `server.mjs`, production на `maks.my` — Caddy.

## Локальный запуск

```bash
export CODEHOG_API_BASE_URL=http://127.0.0.1:8000/codehog/hog
npm run dev
```

Frontend: `http://127.0.0.1:7100/`. Адрес API и необязательный base path меняются переменными
`CODEHOG_API_BASE_URL` и `CODEHOG_FRONTEND_BASE_PATH` без правки исходников.

## Фактический production

- Публичный SPA: `https://maks.my/codehog/` и `https://www.maks.my/codehog/`.
- Исходники: `/opt/codehog-frontend`.
- Публикуемые файлы: `/var/www/codehog-frontend/static`.
- Конфигурация сайта: `/etc/caddy/codehog.caddy`, подключена через `import` в основном Caddyfile.
- Backend проксируется только на `127.0.0.1:8791`; frontend не имеет доступа к его `.env` или БД.

`deploy/Caddyfile.maks.my` — исходник серверной конфигурации. Он разделяет маршруты:

- `/codehog/` и `/codehog/static/` — frontend;
- `/codehog/hog/` и `/codehog/health` — FastAPI backend.

Остальные домены и location этого сервера конфигурация не меняет. Caddy автоматически выпускает и
продлевает HTTPS-сертификаты.

## GitHub Actions

`.github/workflows/ci-cd.yml` содержит два job:

1. `quality`: Node 22, `npm ci`, проверка синтаксиса и 3 frontend-теста;
2. `deploy`: только после `quality`, только из `main`, публикация через SSH, проверка конфигурации
   Caddy, reload и публичный URL check.

Нужны secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PORT`. На сервере
`/opt/codehog-frontend` должен быть git-рабочим каталогом frontend-репозитория. Первый ручной deploy
уже выполнен; запуск GitHub Actions станет проверяемым после загрузки репозитория и настройки secrets.

## Runtime-конфигурация

`static/js/config.js` содержит production-значения `/codehog/hog` и `/codehog`. При same-origin cookie
используют `SameSite=Lax`, а production CORS не требуется. Если frontend размещается на другом сайте,
задайте абсолютный `CODEHOG_API_BASE_URL`, HTTPS, `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true` и точный
frontend origin в backend `CORS_ORIGINS`.

## Ручной deploy

```bash
CODEHOG_DEPLOY_SERVER=user@server bash deploy/deploy.sh
```

Скрипт публикует статические файлы, записывает runtime config, выполняет
`caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile`, перезагружает только Caddy и
проверяет публичный URL. Он не меняет backend, его базу данных или чужие проекты.
