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

## Читалка

- Загружает главу и страницы; `per_page=100`.
- Навигация: стрелки на изображении, клавиши ←/→, кнопки предыдущей/следующей главы.
- `hasNext` учитывает и следующую страницу, и следующую главу: на последней странице
  клик «дальше» ведёт в следующую главу.
- Прогресс сохраняется через `features/progress/api.ts` при загрузке, листании и
  смене главы: `current_page`, `read_percentage = page / total`, `is_completed`
  на последней странице.
- Ошибки загрузки — баннер, пустая глава — сообщение; `aria-live`/alt у изображений.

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
