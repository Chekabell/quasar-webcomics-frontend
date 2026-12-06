# AGENTS.md — фронтенд webcomics (Quasar + Vue 3)

Правила, карта кода и дизайн-система для агентов и участников. Все пути — от корня
`quasar-webcomics-frontend`. Пайплайн работ — `PIPELINE.md`.

## Что это

SPA для чтения комиксов: каталог с фильтрами, карточки комиксов, читалка глав,
профиль, комментарии, оценки, прогресс чтения, кабинет писателя. Работает с Go-API
по префиксу `/api` (прокси в dev-режиме).

Стек: **Quasar 2 / Vue 3 / TypeScript / Pinia / Vite**, SCSS, авторские CSS/SVG-фоны.

## Быстрый старт

```bash
npm ci
cp .env.local.example .env.local   # если появится; сейчас VITE_API_URL=/api
npm run dev:host                   # 0.0.0.0:9000, /api и /media → 127.0.0.1:8080
npm run lint
npm run typecheck
npm run build
```

- `.env.local` (`VITE_API_URL=/api`) перекрывает боевой `.env` и **не коммитится**.
- Dev-прокси `/api` и `/media` настроен в `quasar.config.ts`; API должен быть на
  `127.0.0.1:8080`.
- `allowedHosts: true` нужен для доступа по Tailscale MagicDNS.
- В окружении без записи в `~/.npm` используйте локальный кэш:
  `npm_config_cache="$PWD/.npm-cache" npm ci`.

## Структура: feature-based

```
src/
  features/
    auth/       api, store, pages (вход, регистрация)
    profile/    api (профиль), pages/ProfilePage
    comics/     api, store, pages (главная, карточка, редактор, создание), components
    catalog/    store каталога, tagsStore, components/FilterSidebar, pages/CatalogPage
    reader/     api глав/страниц, store, pages/ChapterPage, components
    comments/   api, store, components
    ratings/    api, store, components/RatingWidget
    progress/   api, store, components/ContinueReading
    search/     GlobalSearch (шапка)
    theme/      themeStore, ThemeToggle
  shared/
    components/ AppHeader, AppFooter, MobileNav, ComicBackdrop, ComicCard
    layouts/    MainLayout
    types/      api, ai, authorize, comic, user, comment, rating, progress
  router/       routes, guard
  stores/       index.ts (Pinia bootstrap — оставлен на уровне приложения)
  boot/         axios.ts (HTTP-клиент, интерсепторы)
  css/          app.scss (токены двух тем), quasar.variables.scss
```

Правила зависимостей:

1. `features/*` могут импортировать `shared/*`, свой `api/store/components` и **api**
   другой фичи, если это осознанная композиция. Оболочка (`shared/layouts/MainLayout`,
   `AppHeader`) — единственное исключение: она собирает search/theme/auth как каркас.
2. **Страницы могут собирать несколько фич** (например, `ComicPage` подключает
   `ChaptersList`, `CommentsSection`, `RatingWidget`). Это композиционный слой.
3. API-клиенты и сторы **не должны** импортировать Vue-компоненты других фич.
4. Общие типы и UI — в `shared`; не дублируйте `Comic`, `User`, `PageMeta`.
5. HTTP-детали не протекают в компоненты: сервис возвращает доменные данные
   (`Promise<Comic>`), а не `AxiosResponse`.

## Карта фич

| Фича | Точка входа | API | Состояние | Ключевые компоненты |
|---|---|---|---|---|
| Аутентификация | `features/auth/pages` | `POST /auth/login`, `/register`, `/logout`, `GET /auth/me` | `auth/store.ts` | `AuthPage`, `RegisterPage` |
| Профиль | `features/profile/pages/ProfilePage.vue` | `PUT /me/password`, `POST/DELETE /me/avatar` | `authStore` + `profile/api.ts` | `ProfilePage` |
| Главная | `features/comics/pages/HomePage.vue` | `/comics/featured`, `/popular`, `/newest` | `catalog/store.ts`, `progressStore` | `FeaturedHero`, `ComicCard`, `ContinueReading` |
| Каталог | `features/catalog/pages/CatalogPage.vue` | `GET /comics` | `catalog/store.ts` | `FilterSidebar`, `ComicCard` |
| Карточка комикса | `features/comics/pages/ComicPage.vue` | `GET /comics/{id}` | `comics/store.ts` | `RatingWidget`, `CommentsSection`, `ChaptersList` |
| Редактор/создание | `features/comics/pages/ComicEditPage.vue`, `AddComicPage.vue` | `POST/PUT/DELETE /comics` | `comics/store.ts` | `ComicForm` |
| AI-теги | `features/comics/components/AiTagSuggestions.vue` (в `ComicForm`) | `POST /comics/{id}/autotag`, `GET /comics/{id}/tag-suggestions`, accept/reject, `GET /ai/status` | `comics/store.ts` + `features/comics/api.ts` | `AiTagSuggestions` |
| Читалка | `features/reader/pages/ChapterPage.vue` | `/chapters/{id}`, `/pages`, `reading-progress` | `reader/store.ts`, `progressStore` | `ChapterPage` |
| Главы | `features/reader/components/ChaptersList.vue` | `POST/PUT/DELETE /chapters` | `reader/store.ts` | `ChapterFormDialog` |
| Комментарии | `features/comments/components/CommentsSection.vue` | `/comments`, `/replies` | `comments/store.ts` | `CommentItem` |
| Оценки | `features/ratings/components/RatingWidget.vue` | `/comics/{id}/rating` | `ratings/store.ts` | `RatingWidget` |
| Прогресс | `features/progress/components/ContinueReading.vue` | `/reading-progress` | `progressStore` | `ContinueReading` |
| Поиск | `features/search/GlobalSearch.vue` | `GET /comics?search=` | локальное состояние | combobox |
| Тема | `features/theme/themeStore.ts` | — | `localStorage['webcomics-theme']` | `ThemeToggle` |

## Дизайн-система

- **Токены** — `src/css/app.scss` (`html[data-theme='dark']` / `light`). Никаких
  хардкод-цветов в компонентах: только `var(--...)`.
- **Темы**: `system` (по умолчанию), `light` (газетная бумага), `dark` (тушь + красный).
  Переключение — `ThemeToggle`, Quasar `Dark` плагин, `data-theme` на `<html>`.
- **Шрифты**: `Bangers` (латиница, дисплей), `Russo One` (кириллица, fallback
  в `--font-display`), `Manrope Variable` (текст). Подключены из `@fontsource`.
- **Фон** — `ComicBackdrop`: авторские SVG/CSS (манга-глаз, силуэт, халфтон,
  скоростные линии, панели). Без внешних картинок и лицензионных рисков.
- **Стеклянные панели** — `.glass-panel`, `.glass-panel--solid`. Обязательно
  предусматривайте fallback: `@supports not (backdrop-filter)` и
  `prefers-reduced-transparency`.
- **Кнопки** — `.btn-accent`, `.btn-ghost`; ссылки-кнопки сохраняют `min-height: 44px`.
- **Контент** — `.content-width` (max 1240px). Страницы **не** используют `q-page`
  (нет `q-layout`): обычный `<div>` + классы, иначе Quasar ругается
  «QPage needs to be a deep child of QLayout».
- **Фон и z-index**: `ComicBackdrop` fixed z-index 0; `app-main`/footer — z-index 1;
  header — 100; mobile nav — 90.

## Доступность (WCAG 2.2 AA)

- Семантические `header/nav/main/footer`, один `h1` на страницу.
- `skip-link` в `MainLayout` ведёт на `#main-content`.
- Все интерактивные элементы — `<button>`/`<a>`/Quasar-кнопки с `aria-label`;
  иконки без текста — `aria-hidden` или подпись.
- Видимый `:focus-visible` (3px accent) задан глобально.
- Формы: `label`/`aria-label`, `autocomplete`, сообщения об ошибках.
- Поиск: `role="combobox"`, `aria-expanded`, `aria-controls`,
  `aria-activedescendant`, клавиши ↑/↓/Enter/Escape.
- Не передавайте смысл только цветом; статусы дублируются текстом/чипом.
- `prefers-reduced-motion` отключает анимации; `prefers-reduced-transparency`
  делает панели непрозрачными.
- Контраст проверяйте при изменении токенов (особенно muted-текст на стекле).

## Контракт API

- Base URL — `VITE_API_URL` (`/api`); авторизация — `Authorization: Bearer <token>`,
  ключ `localStorage` — `authToken`.
- Списки: `{ data, meta: { current_page, per_page, total, last_page, has_next, has_prev } }`.
  Коллекции без пагинации (`/featured`, `/tags`, replies) — `{ data }`.
- Ошибки: `{ error: { code, message, fields } }`; интерсептор в `boot/axios.ts`
  кладёт человекочитаемый `userMessage` в `ApiError`.
- Загрузки — `FormData`; **не задавайте `Content-Type` вручную** (Axios сам добавит
  boundary). Теги — `tags[]`.
- AI: `GET /ai/status` → `{enabled}`; `POST /comics/{id}/autotag` → `202`; список
  подсказок — `{data, meta.run}`; polling 1–2 с останавливается на `ready/failed`
  и при unmount. При `enabled:false` кнопки «Предложить» нет.
- `POST/PUT/DELETE` мутации сопровождайте уведомлением и обновлением локального
  состояния (стор/список), не полагайтесь только на перезагрузку.

## Соглашения кода

- `<script setup lang="ts">`, Composition API, типизированные `defineProps`/`defineEmits`.
- `type`-импорты обязательны (`consistent-type-imports`).
- Сервисы — классы с методами, возвращают данные; стор — состояние/действия;
  компонент — отображение и события.
- Не добавляйте бизнес-логику в шаблоны: вычисления — в `computed`/сторах.
- Формы: общий `ComicForm` для create/edit, `ChapterFormDialog` для глав.
- URL-состояние каталога синхронизируется с query (`search`, `type`, `year_min`,
  `year_max`, `tags`, `sort`, `status`, `page`).
- Удаление — через `$q.dialog` с русскими подписями; `Dialog` подключён в
  `quasar.config.ts` (`plugins: ['Notify', 'Dialog', 'Dark']`).

## Грабли

1. **`exactOptionalPropertyTypes: true`** — опциональные поля интерфейсов
   объявляйте как `?: T | undefined`, если реально можете присвоить `undefined`.
2. **Не используйте `q-page`** без `q-layout`: приложение построено на обычном
   layout-контейнере. Иначе получите ошибку Quasar и пустой экран.
3. **`q-rating`, `q-dialog`, `q-menu`** требуют подключённых плагинов/конфигурации;
   новые Quasar-плагины добавляйте в `framework.plugins`.
4. **FormData + ручной `Content-Type`** ломает multipart: не возвращайте
   `Content-Type: application/json` на уровне axios-инстанса.
5. **Bangers не содержит кириллицы**; для русских заголовков нужен `Russo One`
   в стеке `--font-display`.
6. **`color-mix()`** требует современного браузера; для критичных фонов
   предусматривайте обычный `background`.
7. **Vite dev host**: при доступе по MagicDNS `allowedHosts: true`; иначе 403.
8. **Теги в каталоге = AND** на бэкенде: выбранные теги должны быть все.
9. **Смена пароля отзывает токены** — после успеха нужен повторный вход
   (`authStore.forgetSession()`).
10. **`dist/spa` лежит в git**, хотя должен собираться CI/образом; не коммитьте
    локальные артефакты, если не меняете контракт осознанно.
11. `localStorage` может быть недоступен (private mode) — не падайте, используйте try/catch.
12. `npm install` в этом окружении требует локального npm-кэша (см. быстрый старт).
13. **AI-теги не применяются автоматически** — только по ✓; polling останавливайте при
    unmount и терминальном статусе, иначе получите лишние запросы и утечку таймера.
14. **«Предложить» доступна только для сохранённого комикса**: в create-режиме кнопки
    нет; после сохранения нужен режим редактирования, иначе слать `POST` некуда.

## Тесты и проверки

- `npm run lint` — ESLint flat config, typed rules.
- `npm run typecheck` — `vue-tsc --noEmit`.
- `npm run build` — production SPA.
- Автотестов пока нет (P2 пайплайна): планируются Vitest + Vue Test Utils и
  Playwright-сценарии «каталог → карточка → читалка», «вход → создание комикса».
- E2E-проверки в этом окружении выполнялись через Playwright/Chromium
  (скриншоты в `.runtime`), но в репозиторий они не входят.

## Навигация по AGENTS.md

- `src/features/auth/AGENTS.md`
- `src/features/profile/AGENTS.md`
- `src/features/comics/AGENTS.md`
- `src/features/catalog/AGENTS.md`
- `src/features/reader/AGENTS.md`
- `src/features/comments/AGENTS.md`
- `src/features/ratings/AGENTS.md`
- `src/features/progress/AGENTS.md`
- `src/features/search/AGENTS.md`
- `src/features/theme/AGENTS.md`
- `src/shared/AGENTS.md`
- `src/router/AGENTS.md`
- `src/boot/AGENTS.md`
- `src/stores/AGENTS.md`
