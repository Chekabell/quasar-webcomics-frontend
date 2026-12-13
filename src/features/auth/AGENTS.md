# AGENTS.md — фича `auth`

Вход, регистрация, сессия, refresh, выход и route-guard.

## Файлы

- `api.ts` — `AuthService`: login/register/getUser/logout.
- `store.ts` — `useAuthStore`: user, `isAuthenticated`, ошибки, профильные действия.
- `pages/AuthPage.vue`, `pages/RegisterPage.vue` — формы и редирект.
- `src/shared/auth/{session,refresh}.ts` — общее хранилище токенов и single-flight refresh.
- `src/router/auth.ts` — guard `requiresAuth`.

## Сессия

- Ответ содержит `access_token` и `refresh_token`; access — `localStorage['authToken']`,
  refresh — `localStorage['authRefreshToken']`; ключи не смешивать.
- `login`/`register` сохраняют оба через `saveAuthTokens`; `logout` передаёт refresh
  на сервер; `forgetSession`/смена пароля очищают оба.
- `initialize()` подтягивает `/auth/me`; истёкший access обновляется interceptor-ом.
- Guard пускает `requiresAuth`, если жив access **или** refresh: access мог истечь,
  `initialize` обновит пару.

## API

`POST /auth/{login,register,refresh,logout}`, `GET /auth/me`.
Ошибки — `ApiError.userMessage`; 401 от login/register/refresh не запускает refresh.

## Грабли

- Не используй `isAuthenticated` в guard до `initialize`: стор может быть не готов.
- Смена пароля отзывает все токены — очисти сессию и уйди на `/auth`.
- Пользователь в API — `avatar`, не `image`.
- `localStorage` может бросать исключение; используй safe-обёртки из `session.ts`.
- Не дублируй refresh-логику в сторе или компонентах — она в `shared/auth/refresh`.
