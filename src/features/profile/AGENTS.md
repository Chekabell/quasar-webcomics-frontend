# AGENTS.md — фича `profile`

Профиль текущего пользователя: данные, аватар, смена пароля, история чтения.

## Файлы

- `api.ts` — `UsersService`: updatePassword/uploadAvatar/deleteAvatar.
- `pages/ProfilePage.vue` — UI профиля и формы.
- Состояние пользователя — в `features/auth/store.ts` (единый источник).

## API

- `PUT /me/password` — текущий, новый и подтверждение.
- `POST /me/avatar` — multipart `avatar`, JPEG/PNG/WebP ≤5 МБ.
- `DELETE /me/avatar` — удалить.
- Ответы аватара — обновлённый пользователь (`avatar` URL).

## UI

- Шапка: аватар, имя, email, роль.
- Аватар: `q-file` → `authStore.uploadAvatar`; удаление — `authStore.deleteAvatar`.
- Пароль: 8+ символов и совпадение; после успеха — уведомление, очистка обоих
  токенов и переход на `/auth`.
- «Продолжить чтение» — `features/progress/components/ContinueReading.vue`.
- Формы — `q-form @submit.prevent`, кнопки `type="submit"`.

## Маршрут

`/user`, `name: 'user'`, `meta.requiresAuth`; страница дополнительно проверяет
авторизацию.

## Грабли

- После смены пароля все сессии отозваны — не продолжай с текущим токеном.
- Аватар — `user.avatar`, не `user.image`.
- Не держи локальную копию пользователя: обновляй `authStore.user`.
- `q-file` отдаёт `File | null`; проверяй перед загрузкой.
