# AGENTS.md — `src/router`

Маршрутизация SPA и guard авторизации.

## Файлы

| Файл | Назначение |
|---|---|
| `routes.ts` | Дерево маршрутов, lazy-import страниц, meta |
| `index.ts` | Создание router, history mode, подключение guard |
| `auth.ts` | `beforeEach`: проверка `localStorage['authToken']` для `requiresAuth` |

## Маршруты

| Путь | Имя | Компонент | Доступ |
|---|---|---|---|
| `/` | `home` | `features/comics/pages/HomePage.vue` | публично |
| `/catalog` | `catalog` | `features/catalog/pages/CatalogPage.vue` | публично |
| `/comics/:comicId` | `comic` | `features/comics/pages/ComicPage.vue` | публично (черновик — автор/админ) |
| `/comics/:comicId/edit` | `comic-edit` | `features/comics/pages/ComicEditPage.vue` | `requiresAuth` |
| `/comics/:comicId/chapters/:chapterId` | `chapter` | `features/reader/pages/ChapterPage.vue` | публично |
| `/auth` | `auth` | `features/auth/pages/AuthPage.vue` | публично |
| `/register` | `register` | `features/auth/pages/RegisterPage.vue` | публично |
| `/user` | `user` | `features/profile/pages/ProfilePage.vue` | `requiresAuth` |
| `/writer/add-comics` | `adding-comics` | `features/comics/pages/AddComicPage.vue` | `requiresAuth` |

Родитель — `shared/layouts/MainLayout.vue`; все страницы — его дети.

## Guard

- Смотрит только наличие токена, а не `authStore.isAuthenticated`: на первом
  рендере стор может быть ещё не инициализирован.
- При отсутствии токена редиректит на `{ name: 'auth', query: { redirect: to.fullPath } }`.
- Роль (`writer`/`admin`) guard **не** проверяет — это делает бэкенд; UI прячет
  недоступные действия, но не является защитой.

## Как добавить страницу

1. Создайте страницу в `features/<feature>/pages/`.
2. Добавьте маршрут с `name`, lazy import и `meta.requiresAuth`, если нужно.
3. Обновите навигацию (`shared/components/AppHeader.vue`, при необходимости
   `MobileNav.vue` и `routes`).
4. Добавьте ссылку/переход из существующих страниц.
5. Проверьте `npm run typecheck` и прямой переход по URL (и с токеном, и без).

## Грабли

- Router history mode `history`; для статики нужен fallback на `index.html`
  (Caddy/nginx), иначе deep-link даст 404.
- Не используйте `process.env` в рантайме: Quasar подставляет переменные при сборке.
- Lazy import страниц обязателен — не превращайте в статические.
- `props: true` нужен страницам, которые принимают route-параметры как props.
- После смены пароля пользователь разлогинен: guard отправит на `/auth`.
- `redirect` из query — строка; не передавайте внешние URL.
