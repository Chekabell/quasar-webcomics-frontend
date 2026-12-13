# AGENTS.md — фронтенд webcomics (Quasar + Vue 3)

SPA для чтения комиксов: каталог, карточка, читалка, профиль, комментарии,
оценки, прогресс, кабинет писателя. Стек: Quasar 2 / Vue 3 / TypeScript / Pinia /
Vite. API — `/api` (dev-прокси в `quasar.config.ts`).

## Быстрый старт

```bash
npm ci
npm run dev:host          # 0.0.0.0:9000, /api и /media → 127.0.0.1:8080
npm run lint
npm run typecheck
npm run build             # dist/spa
```

`.env.local` с `VITE_API_URL=/api` не коммитится. Без записи в `~/.npm`:
`npm_config_cache="$PWD/.npm-cache" npm ci`.

## Структура

`src/features/*` — фичи (auth, profile, comics, catalog, reader, comments,
ratings, progress, search, theme); `src/shared` — компоненты, layout, типы;
`src/router`, `src/boot`, `src/stores`, `src/css`. Подробности — в AGENTS фич.

## Границы

1. `features/*` импортируют `shared/*`, свой api/store/components и **api** другой
   фичи. Страницы могут собирать несколько фич; API-клиенты и сторы — не
   импортируют Vue-компоненты.
2. Общие типы (`Comic`, `User`, `PageMeta`, `ApiError`) — только в `shared/types`.
3. HTTP-детали не протекают в компоненты: сервис возвращает доменные данные.
4. Никакой бизнес-логики в шаблонах: `computed`/стор. Мутации — через api/store.
5. Формы одной страницы — локальный `reactive`, не «god store».

## Дизайн и доступность

- Только токены из `src/css/app.scss`; хардкод цветов запрещён.
- Темы `system|light|dark`, `data-theme` на `<html>`, Quasar `Dark`.
- Шрифты: Bangers (латиница), Russo One (кириллица), Manrope (текст).
- `.glass-panel` требует fallback для `backdrop-filter` и
  `prefers-reduced-transparency`; `prefers-reduced-motion` отключает анимации.
- Семантика, один `h1`, skip-link, `aria-label` у иконок, видимый focus-ring,
  формы с label, ошибки текстом, зоны ≥44px.
- Страницы **не** используют `q-page` без `q-layout` — приложение на своём layout.

## API и сессия

- Base URL — `VITE_API_URL`; `Authorization: Bearer <access>`; access —
  `localStorage['authToken']`, refresh — `localStorage['authRefreshToken']`.
- `401` (кроме login/register/refresh) → single-flight `POST /auth/refresh` →
  повтор запроса; при неудаче сессия очищается и редирект на `/auth`.
- Списки — `{ data, meta }`; коллекции — `{ data }`; ошибки —
  `{ error: { code, message, fields } }`, interceptor кладёт `userMessage`.
- `FormData` без ручного `Content-Type`; теги — `tags[]`.
- Несколько тегов в каталоге — **OR**.
- Теги: `POST/PUT/DELETE /tags[/{id}]` только admin; 409 — дубликат/используется.
- Главы: создание — **201**; `pages_status=pending|processing` опрашивается,
  `ready` открывает главу, `failed` показывает `pages_error`.

## Проверки

```bash
npm run lint
npm run typecheck
npm run build
```

Автотестов в репозитории нет; UI проверяется Playwright вручную/в `.runtime`.
После изменения исходников пересобери `dist/spa` (он в git для prebuilt-деплоя)
и закоммить вместе с кодом. Новых зависимостей без необходимости не добавляй.

## Грабли

- `exactOptionalPropertyTypes`: опциональные поля — `?: T | undefined`.
- `q-page` без `q-layout` даёт пустой экран/ошибку.
- FormData + ручной `Content-Type` ломает multipart.
- Bangers не содержит кириллицу — нужен Russo One в `--font-display`.
- `color-mix()` и `backdrop-filter` требуют fallback.
- Vite dev за MagicDNS: `allowedHosts: true`, иначе 403.
- Не меняй `quasar.config.ts` без проверки прокси и `allowedHosts`.
- Смена пароля отзывает токены: очисти сессию и уйди на `/auth`.
- `localStorage` может бросать исключение — используй safe-обёртки.
- `dist/spa` — осознанный артефакт; не удаляй и не коммить случайную сборку.

## Навигация по AGENTS.md

`src/features/{auth,profile,comics,catalog,reader,comments,ratings,progress,search,theme}/AGENTS.md`,
`src/shared/AGENTS.md`, `src/router/AGENTS.md`, `src/boot/AGENTS.md`,
`src/stores/AGENTS.md`.
