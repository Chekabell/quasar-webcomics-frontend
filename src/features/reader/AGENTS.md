# AGENTS.md — фича `reader`

Читалка, навигация по страницам/главам, управление главами, прогресс.

## Файлы

- `api.ts` — `ChaptersService`: список, глава, страницы, CRUD.
- `store.ts` — `useChaptersStore`: список, пагинация, CRUD, refreshChapter.
- `pages/ChapterPage.vue`, `components/ChaptersList.vue`, `ChapterFormDialog.vue`.
- `pagesStatus.ts` — общий контракт статусов и polling.

## API

- `GET /comics/{comicId}/chapters` → `{data, meta}`.
- `GET .../chapters/{id}` → глава + next/previous + reading_progress.
- `GET .../pages?page&per_page` → страницы (`image_url`, `page_number`).
- `POST` — multipart: title, chapter_number, chapter_decimal?, pages_zip.
- `PUT` — частичное обновление; ZIP необязателен; `DELETE` — soft delete.
- Создание всегда **201**; асинхронность — `pages_status` (не HTTP-код).

## Статусы

`pending → processing → ready|failed`. `ChaptersList`/`ChapterPage` опрашивают
`getChapter` каждые 2 с (до 60 попыток) при pending/processing; `failed` показывает
`pages_error`; polling останавливается на ready/failed/unmount. Кнопка главы
недоступна, пока статус не ready.

## Режимы

- `pages` — постранично, стрелки/клавиши, глобальный номер страницы.
- `webtoon` — вертикальная лента, чанки по 100, lazy, IntersectionObserver.
- Режим — `localStorage['webcomics-reader-mode']` + `?mode=webtoon`; переключение
  сохраняет текущую страницу. Прогресс: `current_page`, `read_percentage`,
  `is_completed` только на последней странице; webtoon дебаунсит сохранение.

## Грабли

- Не завязывайся на 202: бэкенд всегда 201, смотри `pages_status`.
- Не отправляй `pages_zip` при обновлении без замены — страницы должны остаться.
- `chapter_decimal` приходит `null` при 0; для сброса отправляй 0.
- route-параметры — строки, id — числа.
- Прогресс сохраняется только авторизованным; ошибки не ломают чтение.
- `per_page` страниц ограничен 100.
