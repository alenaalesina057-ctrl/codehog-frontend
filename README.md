# CodeHogwarts Frontend — независимое статическое SPA

Клиент учебной платформы CodeHogwarts: лендинг, диагностика, регистрация, курс, редактор кода,
ёжик-помощник, профиль, магазин, коллекция и admin-интерфейс. **Backend находится в отдельном
репозитории `codehog` и доступен только через JSON API.** Здесь нет FastAPI, Jinja, SQLAlchemy или БД.

## Требования

- Node.js 20+;
- запущенный `codehog-backend` для рабочих данных;
- внешние сборщики и npm-зависимости не требуются.

## Быстрый запуск двух проектов

Терминал 1 — backend:

```bash
cd codehog-backend
cp .env.example .env
bash run.sh
```

Терминал 2 — frontend:

```bash
cd codehog-frontend
npm run dev
```

Открыть `http://127.0.0.1:7100/`. Backend Swagger находится на
`http://127.0.0.1:8000/codehog/hog/docs`.

`npm run dev` автоматически использует локальный API `http://127.0.0.1:8000/codehog/hog`.
Адрес можно сменить без правки кода:

```bash
CODEHOG_API_BASE_URL=https://maks.my/codehog/hog npm run dev
```

CLI-параметры пробрасываются в frontend-сервер:

```bash
npm run dev -- --host 0.0.0.0 --port 7101
```

## Конфигурация

`static/js/config.js` содержит production-настройки:

```js
window.CODEHOG_CONFIG = Object.freeze({
  apiBaseUrl: "/codehog/hog",
  basePath: "/codehog",
});
```

Локальный `server.mjs` динамически заменяет этот файл значениями переменных:

- `CODEHOG_API_BASE_URL` — полный backend API prefix или same-origin путь;
- `CODEHOG_FRONTEND_BASE_PATH` — пусто локально, `/codehog` на production;
- `PORT` — порт frontend, по умолчанию 7100.

Все `fetch` используют `credentials: "include"`, поэтому подписанная backend-сессия работает и при
разных origins. Backend должен разрешить точный frontend origin через `CORS_ORIGINS`.

## Структура

```text
static/
├── index.html               # единственный неизменяемый SPA shell
├── js/
│   ├── config.js            # runtime-контракт с backend
│   ├── app.js               # API client, routing и основные экраны
│   ├── lesson.js            # проверка заданий и безопасный помощник
│   └── ...                  # test, shop, wheel, errors, landing
├── css/style.css
└── img/                     # все ежи, логотипы и мемы
server.mjs                   # dependency-free dev server и security headers
scripts/check-static.mjs     # синтаксис всех JS-файлов
tests/frontend.test.mjs      # 3 независимых Node-теста
deploy/                      # Caddy, ручной deploy и инструкция
.github/workflows/ci-cd.yml  # frontend quality → deploy
```

## Проверки

```bash
npm ci
npm run check
npm test
```

Проверяются синтаксис 9 JavaScript-файлов, SPA shell, health, runtime API config, production base
path, frontend-изображения, CSP и отсутствие выдачи backend-маршрутов frontend-сервером.

## Production и CI/CD

`.github/workflows/ci-cd.yml` запускает `quality` на PR/push и публикует frontend только после успеха
и только из `main`. `deploy/Caddyfile.maks.my` разделяет маршруты:

- frontend: `/codehog/`, `/codehog/static/`;
- backend: `/codehog/hog/`, `/codehog/health`.

Так репозитории и процессы независимы, а браузер работает с одним сайтом и обычными `SameSite=Lax`
cookie. Подробности — в `deploy/README.md`.
