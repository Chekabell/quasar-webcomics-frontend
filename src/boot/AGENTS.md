# AGENTS.md — `src/boot`

Boot-файлы Quasar и HTTP-клиент.

## Файлы

| Файл | Назначение |
|---|---|
| `axios.ts` | `api` (Axios instance), базовый URL, Bearer-токен, разбор ошибок |
| `.gitkeep` | — |

## HTTP-клиент

- `baseURL = import.meta.env.VITE_API_URL` (`/api` в dev/prod за прокси).
- Request interceptor читает `localStorage['authToken']` и ставит
  `Authorization: Bearer <token>`.
- Response interceptor превращает ошибку бэкенда
  `{ error: { code, message, fields } }` в `ApiError` с `userMessage`, `status`, `fields`.
- **Не задавайте `Content-Type` вручную** для `FormData`: браузер/Axios добавит boundary.
  Для JSON Content-Type выставляется автоматически.
- Не добавляйте бизнес-логику (401-редиректы, refresh) без отдельного решения:
  это P2 (безопасность).

## Сервисы

Фичевые API-клиенты импортируют `{ api } from 'src/boot/axios'` и возвращают
доменные данные, а не `AxiosResponse`:

```ts
const { data } = await api.get<Comic>(`/comics/${id}`);
return data;
```

## Грабли

- Не создавайте второй Axios-инстанс — токен и обработка ошибок должны быть общими.
- `config.headers.Authorization` работает и с `AxiosHeaders`, но не заменяйте
  заголовки целиком.
- Не логируйте токены и тела авторизации.
- Ошибка сети не имеет `response`; UI должен показать «Сервер недоступен».
- В `ApiError` поля `status`/`fields` опциональны — с `exactOptionalPropertyTypes`
  присваивайте их условно.
