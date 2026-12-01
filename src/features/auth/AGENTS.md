# AGENTS.md — фича `auth`

Вход, регистрация, сессия, выход и глобальный route-guard.

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `AuthService`: `login`, `register`, `getUser`, `logout`; возвращает доменные данные |
| `store.ts` | `useAuthStore`: пользователь, токен, `isAuthenticated`, ошибки, профильные действия |
| `pages/AuthPage.vue` | Вход + состояние «уже авторизован» |
| `pages/RegisterPage.vue` | Регистрация |

## API

| Метод | Назначение |
|---|---|
| `POST /auth/login` | `{ email, password }` → `AuthResponse` |
| `POST /auth/register` | `{ name, email, password, password_confirmation }` → `AuthResponse` |
| `GET /auth/me` | текущий пользователь |
| `POST /auth/logout` | отзыв access- и refresh-сессии |

`AuthResponse`: `{ user, access_token, refresh_token, token_type, expires_in }`.
Токен хранится в `localStorage` под ключом **`authToken`** — этот же ключ читает
Axios-интерсептор (`src/boot/axios.ts`) и route-guard.

## Состояние (`store.ts`)

- `token`, `user`, `isAuthenticated`, `errorMessage`.
- `login` / `register` применяют сессию (`applySession`) и сохраняют токен.
- `initialize()` вызывается в `MainLayout`: при наличии токена подтягивает `/auth/me`,
  при ошибке очищает сессию.
- `getUser`, `uploadAvatar`, `deleteAvatar`, `changePassword` — профильные действия,
  работают через `features/profile/api.ts`; результат обновляет `user`.
- `forgetSession()` — локальный выход без запроса (используется после смены пароля,
  когда сервер уже отозвал токены).
- `logout()` — серверный выход с fallback-очисткой при сетевой ошибке.

## Роутинг

- Имена маршрутов: `auth`, `register`; `/user` требует `meta.requiresAuth`.
- Guard — `src/router/auth.ts`: смотрит `localStorage.getItem('authToken')`, а не
  стор, чтобы не зависеть от порядка инициализации Pinia.
- После входа `AuthPage` уходит на `redirect` из query или на главную.

## Грабли

- **Не используйте `isAuthenticated` в guard** до `initialize()`: на первом рендере
  он может быть ещё не восстановлен. Для guard достаточно токена.
- Смена пароля отзывает **все** токены; после успеха вызывайте
  `authStore.forgetSession()` и отправляйте на `/auth`.
- Пользователь в ответе API имеет `avatar`, а не `image`.
- `localStorage` может бросать исключение в приватном режиме — изменения читайте/пишите
  через try/catch (в сторе уже есть).
- Не добавляйте сюда работу с комментариями/оценками — это отдельные фичи.
