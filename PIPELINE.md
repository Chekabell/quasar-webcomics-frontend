# Пайплайн работ: фронтенд webcomics

Стек: Quasar 2 (Vue 3, Pinia, TypeScript, Vite) + Go-API (`/api`, `data`/`meta`,
snake_case, opaque-токены). Репозиторий — `quasar-webcomics-frontend`.

## Сделано

- [x] P0: локальный запуск, `/api` и `/media` через прокси, auth, ошибки Go,
  типы DTO, пагинация, теги, читалка, публикация, FormData без Content-Type.
- [x] P1: профиль/пароль/аватар, регистрация, комментарии, оценки, прогресс,
  CRUD комикса и глав, фильтры/URL, featured, скелетоны/ошибки.
- [x] UI: две темы, `ComicBackdrop`, стеклянная шапка, живой поиск, каталог,
  мобильная навигация, webtoon-режим, доступность.
- [x] Refresh-flow: access+refresh в localStorage, single-flight refresh,
  очередь 401, logout/смена пароля очищают оба токена.
- [x] Админка тегов: `loadError` отделён от ошибок мутаций; 409 не прячет список.
- [x] Главы: контракт 201 + `pages_status`; polling pending/processing.
- [x] `dist/spa` собирается и лежит в git осознанно для prebuilt-деплоя.

## Осталось

- [ ] P2: Vitest + Vue Test Utils для сервисов/сторов.
- [ ] P2: Playwright-сценарии «каталог → карточка → читалка» и
  «вход → создание комикса» в CI.
- [ ] P2: GitHub Actions `npm ci → lint → typecheck → test → build`.
- [ ] UI: axe/Lighthouse по обеим темам, контраст muted-текста.
- [ ] UI: полный keyboard-only сценарий (поиск → каталог → карточка → читалка).
- [ ] P3: SEO/OG, favicon-набор, CSP/source maps, кэширование статики.

## Запуск

```bash
cd quasar-webcomics-frontend
npm ci
npm run dev:host          # :9000; /api и /media → 127.0.0.1:8080
npm run lint && npm run typecheck && npm run build
```

Полный стенд Podman (SPA + API + Postgres) — из корня рабочей области:
`podman compose -f go-webcomics-back/container-compose.yml up -d --build`,
сайт `http://127.0.0.1:9000`. Демо-данные:
`exec api seed -tags -users -demo -comics=12`.

## Definition of Done

1. `lint`, `typecheck`, `build` без ошибок.
2. Каталог/карточка/читалка открываются, вход и создание главы работают.
3. Нет ошибок в консоли; 401 корректно обновляет сессию или разлогинивает.
4. `dist/spa` пересобран, если менялись исходники.
5. Контракт API не разошёлся с `docs/API.md`/`openapi.yaml`.

## Примечания

- `dist/spa` — осознанный артефакт: production-образ (`Containerfile.prebuilt`)
  копирует его; не удалять и не коммитить случайную сборку.
- Refresh-токен хранится в localStorage; XSS-риск принимается осознанно.
- `VITE_API_URL` приходит из окружения; `.env.local` — только для разработки.
