# AGENTS.md — фича `ratings`

Оценки комикса: средний рейтинг, количество, персональная оценка.

## Файлы

- `api.ts` — `RatingsService`: get/set/remove.
- `store.ts` — `useRatingsStore`: summary, load, setRate, clearRate.
- `components/RatingWidget.vue`.

## API

- `GET /comics/{id}/rating` → `{rating, ratings_count, my_rate}`.
- `PUT` — `{rate: 1..5}`; `DELETE` — сброс; ответ — summary.
- `my_rate` только авторизованному; гостю `null`.

## UI

- Средний рейтинг и количество видны всем.
- Звёзды интерактивны только авторизованным и для published; для черновика —
  подпись «Оценки доступны после публикации».
- После мутации — уведомление, summary из ответа; `saving` блокирует звёзды.

## Грабли

- `comic.rating` может отставать от виджета — держи summary.
- Не округляй рейтинг перед API: бэкенд считает avg с 2 знаками.
- `q-rating` может отдавать `null`; не отправляй его как оценку.
- Отдельного маршрута нет — компонент на странице комикса.
