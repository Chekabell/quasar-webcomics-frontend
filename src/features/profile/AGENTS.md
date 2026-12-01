# AGENTS.md — фича `profile`

Профиль текущего пользователя: данные, аватар, смена пароля, история чтения.

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `UsersService`: `updatePassword`, `uploadAvatar`, `deleteAvatar` |
| `pages/ProfilePage.vue` | UI профиля, формы аватара и пароля |

`user` и действия профиля живут в `features/auth/store.ts` — там единый источник
истины о текущем пользователе. Страница вызывает `authStore.*`, а не `usersService`
напрямую.

## API

| Метод | Назначение |
|---|---|
| `PUT /me/password` | `{ current_password, new_password, new_password_confirmation }` |
| `POST /me/avatar` | multipart, поле `avatar`, JPEG/PNG/WebP до 5 МБ |
| `DELETE /me/avatar` | удалить аватар |

`POST`/`DELETE /me/avatar` возвращают обновлённого пользователя (`avatar` — URL).

## UI

- Шапка профиля: аватар, имя, email, роль (читатель/писатель/админ).
- Загрузка аватара: `q-file` → `authStore.uploadAvatar(file)` → обновление `user`.
- Удаление аватара: `authStore.deleteAvatar()`.
- Смена пароля: валидация 8+ символов и совпадения; после успеха — уведомление,
  `forgetSession()` и переход на `/auth`.
- Блок «Продолжить чтение» переиспользует `features/progress/components/ContinueReading.vue`.
- Формы используют `q-form` с `@submit.prevent`, кнопки — `type="submit"`.

## Маршрут

`/user`, `name: 'user'`, `meta: { requiresAuth: true }`. Если пользователь не
авторизован, страница показывает приглашение войти (дополнительная страховка к guard).

## Грабли

- После смены пароля все сессии отозваны — не пытайтесь продолжить работу с текущим
  токеном.
- Аватар — это `user.avatar`, не `user.image`.
- Не дублируйте состояние пользователя локальным `ref`: обновляйте `authStore.user`,
  иначе шапка и профиль разойдутся.
- `q-file` отдаёт `File | null`; проверяйте перед загрузкой.
