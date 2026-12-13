# AGENTS.md — `src/router`

Маршрутизация SPA и guard авторизации.

## Файлы

- `routes.ts` — дерево маршрутов, lazy import, meta.
- `index.ts` — history mode, подключение guard.
- `auth.ts` — `beforeEach` с `hasAuthSession()`.

## Маршруты

| Путь | Имя | Доступ |
|---|---|---|
| `/` | `home` | публично |
| `/catalog` | `catalog` | публично |
| `/comics/:comicId` | `comic` | публично (черновик — автор/админ) |
| `/comics/:comicId/edit` | `comic-edit` | `requiresAuth` |
| `/comics/:comicId/chapters/:chapterId` | `chapter` | публично |
| `/auth`, `/register` | `auth`, `register` | публично |
| `/user` | `user` | `requiresAuth` |
| `/writer/add-comics` | `adding-comics` | `requiresAuth` |

Родитель — `MainLayout`; все страницы — его дети.

## Guard

- `hasAuthSession()` истинно, если жив access **или** refresh: access мог истечь,
  `initialize` обновит пару.
- Нет сессии → `{name:'auth', query:{redirect: to.fullPath}}`.
- Роль не проверяется: это бэкенд; UI лишь прячет действия.

## Правила

- Lazy import страниц обязателен; `props: true` для route-параметров.
- History mode требует fallback на `index.html` в nginx/Caddy.
- `redirect` — только внутренний путь, не внешний URL.
- После смены пароля сессия очищается, guard отправит на `/auth`.

## Грабли

- Не используй `isAuthenticated` до `initialize`: стор может быть не готов.
- Не подменяй `process.env` в рантайме — Quasar подставляет при сборке.
- Не добавляй route-гард на роль без серверной проверки.
