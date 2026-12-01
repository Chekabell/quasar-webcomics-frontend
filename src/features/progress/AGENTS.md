# AGENTS.md — фича `progress`

Прогресс чтения и блок «Продолжить чтение».

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `ProgressService`: `save`, `getByComic`, `list` |
| `store.ts` | `useProgressStore`: список, загрузка, сохранение |
| `components/ContinueReading.vue` | Карточки «продолжить чтение» на главной и в профиле |

## API

| Метод | Назначение |
|---|---|
| `PUT /comics/{comicId}/chapters/{chapterId}/reading-progress` | `{ current_page, read_percentage, is_completed }` |
| `GET /comics/{comicId}/reading-progress` | прогресс по комиксу; 404 → `null` |
| `GET /reading-progress?page&per_page` | список с вложенными `comic` и `chapter` |

На бэкенде одна запись на пару `(user_id, comic_id)`; upsert.

## Состояние и UI

- `items`, `currentPage`, `pagesCount`, `loading`, `saving`, `errorMessage`.
- `loadList` вызывается только для авторизованных; при выходе `reset()`.
- `ContinueReading` показывает скелетон/пустое состояние/ошибку, карточки ведут
  в главу на текущей странице.
- `progressStore.saveProgress` вызывается из `ChapterPage`: при загрузке, листании,
  переходе между главами; `read_percentage = page_number / total`.
- `is_completed` выставляется только на последней странице (**не** при наличии
  следующей главы — иначе глава никогда не завершится).

## Математика

- `read_percentage` — доля 0…1; если страниц нет — 0.
- `current_page` — номер страницы (`page_number`), не индекс.
- Для нескольких страниц API (`per_page=100`) номер остаётся глобальным.

## Грабли

- API прогресса возвращает 404, когда записи ещё нет; `getByComic` превращает это
  в `null`, не показывайте ошибку.
- Не отправляйте `current_page=0`: бэкенд валидирует `>= 1`.
- Прогресс сохраняется «тихо»: сетевые ошибки не должны ломать чтение.
- `ContinueReading` не должен рендериться для гостя (проверка auth store внутри).
- После смены комикса/главы список в профиле не обновляется автоматически —
  перезагрузите страницу или вызовите `loadList`.
- Не храните прогресс в localStorage: источник истины — API.
