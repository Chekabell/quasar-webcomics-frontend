# AGENTS.md — фича `progress`

Прогресс чтения и блок «Продолжить чтение».

## Файлы

- `api.ts` — `ProgressService`: save/getByComic/list.
- `store.ts` — `useProgressStore`: список, загрузка, сохранение.
- `components/ContinueReading.vue`.

## API

- `PUT /comics/{comicId}/chapters/{chapterId}/reading-progress` —
  `{current_page, read_percentage, is_completed}`.
- `GET /comics/{comicId}/reading-progress`; 404 → `null`.
- `GET /reading-progress` → список с вложенными comic/chapter.
- Одна запись на `(user_id, comic_id)`, upsert.

## Состояние

- `items`, pagination, loading/saving/error.
- `loadList` только авторизованным; при выходе `reset()`.
- `ContinueReading` показывает скелетон/пусто/ошибку; ведёт в главу на странице.
- `saveProgress` вызывается из `ChapterPage`; `read_percentage = page_number/total`.
- `is_completed` — только последняя страница (не «есть следующая глава»).

## Грабли

- 404 при отсутствии записи — норма, не показывай ошибку.
- `current_page` — номер страницы, не индекс; 0 запрещён.
- Сетевые ошибки сохранения не должны ломать чтение.
- Не рендери `ContinueReading` гостю.
- Источник истины — API, не localStorage.
