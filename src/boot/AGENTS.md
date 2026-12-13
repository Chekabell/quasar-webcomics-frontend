# AGENTS.md — `src/boot`

Boot-файлы Quasar и HTTP-клиент.

## axios.ts

- `api = axios.create({ baseURL: import.meta.env.VITE_API_URL })`.
- Request interceptor берёт access из `shared/auth/session` и ставит Bearer.
- Response interceptor:
  - 401 (кроме login/register/refresh) → single-flight `refreshSession()`;
  - успех — сохранить оба токена и повторить исходный запрос (`_retry`);
  - неудача — очистить сессию, событие `expired`, редирект на `/auth`;
  - одновременные 401 ждут один refresh; если токен уже обновлён — повтор без refresh.
- Ошибки бэкенда превращаются в `ApiError` с `userMessage/status/fields`.
- **FormData** — без ручного `Content-Type`; JSON — автоматически.
- Не создавай второй axios-инстанс: токены и ошибки общие.

## Сессия

`shared/auth/session.ts` — safe localStorage, события `updated/cleared`;
`shared/auth/refresh.ts` — «голый» axios, без интерсептора, защита от гонки.
Ключи: `authToken`, `authRefreshToken`.

## Сервисы

Фичевые API импортируют `{ api }` и возвращают доменные данные, не `AxiosResponse`.

## Грабли

- Не логируй токены и тела авторизации.
- Сетевой сбой не имеет `response` — показывай «Сервер недоступен».
- `status/fields` опциональны; при `exactOptionalPropertyTypes` присваивай условно.
- Не добавляй refresh-логику в компоненты/сторы — только сюда.
