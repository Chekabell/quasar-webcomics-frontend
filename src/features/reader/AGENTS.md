# AGENTS.md — фича `reader`

Читалка главы, навигация по страницам и главам, управление главами, прогресс.

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `ChaptersService`: `getChapters`, `getChapter`, `getPages`, `createChapter`, `updateChapter`, `deleteChapter` |
| `store.ts` | `useChaptersStore`: список глав, пагинация, CRUD, `refreshChapter` |
| `pages/ChapterPage.vue` | Читалка: страницы, стрелки, клавиатура, сохранение прогресса |
| `components/ChaptersList.vue` | Список глав в карточке комикса, действия автора |
| `components/ChapterFormDialog.vue` | Диалог создания/редактирования главы |

## API

- `GET /comics/{comicId}/chapters?page&per_page` → `{ data, meta }`.
- `GET /comics/{comicId}/chapters/{chapterId}` → глава с `next_chapter`,
  `previous_chapter`, `reading_progress`.
- `GET /comics/{comicId}/chapters/{chapterId}/pages?page&per_page` →
  `{ data: Page[], meta }`; страницы содержат `image_url`, `page_number`.
- `POST /comics/{comicId}/chapters` — multipart: `title`, `chapter_number`,
  `chapter_decimal?`, `pages_zip`.
- `PUT /comics/{comicId}/chapters/{chapterId}` — частичное обновление; новый ZIP
  необязателен.
- `DELETE /comics/{comicId}/chapters/{chapterId}`.

## Статусы обработки архива

`pending` → `processing` → `ready` / `failed`. В sync-режиме глава создаётся сразу
`ready`; в queue-режиме `ChaptersList` и `ChapterPage` опрашивают `getChapter`
раз в 2 секунды (до 60 попыток) и обновляют статус. `failed` показывает
`pages_error`.

## Режимы читалки

Два режима, переключатель в sticky-панели:

- **`pages`** — постранично: `getPages(page, 100)`, стрелки/клавиши ←/→,
  счётчик страниц; при переходе за последнюю страницу открывается следующая глава.
- **`webtoon`** — вертикальная лента: `loadAllPages()` собирает чанки по 100
  (не более 20 чанков), изображения `loading="lazy"`, `content-visibility: auto`,
  `IntersectionObserver` определяет текущую страницу и сохраняет прогресс.

Режим:
- хранится в `localStorage['webcomics-reader-mode']`;
- в URL — `?mode=webtoon` (page-режим убирает параметр);
- переключение сохраняет текущую страницу: webtoon → pages загружает нужный чанк
  и ставит индекс, pages → webtoon загружает все страницы и скроллит к текущей;
- на мобильных webtoon предпочтительнее, но выбор запоминается.

Прогресс:
- `current_page` — номер страницы, `read_percentage = page_number / total`;
- `is_completed` — последняя страница последнего чанка;
- в webtoon сохранение дебаунсится (450 мс), в pages — сразу.

Ошибки загрузки — баннер, пустая глава — сообщение; `alt` у изображений,
`aria-pressed` у переключателя режимов.

## Список глав

- `useChaptersStore.loadChapters(comicId, page)`.
- `ChaptersList` показывает номер, название, статус, кнопки edit/delete для
  admin или автора комикса.
- Создание/редактирование — `ChapterFormDialog` (эмитит `ChapterWriteInput`).
- После сохранения — уведомление и polling, если статус не `ready`.
- Удаление — `$q.dialog` с подтверждением.
- Клик по главе заблокирован, пока `pages_status !== 'ready'`.

## Грабли

- **Не удаляйте/не заменяйте ZIP без коммита** — этим занимается бэкенд; фронт лишь
  передаёт файл.
- Для обновления без ZIP не отправляйте `pages_zip`: страницы должны остаться.
- `chapter_decimal`: бэкенд возвращает `null` при 0; при сохранении отправляйте `0`,
  если нужно сбросить.
- `comic_id`/`id` — числа; route-параметры — строки.
- Polling должен останавливаться при unmount и после `ready`/`failed`.
- Прогресс сохраняется только авторизованным; не показывайте ошибку гостю.
- Бэкенд ограничивает `per_page` страниц значением 100.
