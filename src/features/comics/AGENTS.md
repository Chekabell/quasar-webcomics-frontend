# AGENTS.md — фича `comics`

Главная, каталог-карточка комикса, создание/редактирование/удаление, featured-герой.

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `ComicsService`: `getFeatured`, `getPopular`, `getNewest`, `getRandomComic`, `getComics`, `getComic`, `createComic`, `updateComic`, `publishComic`, `deleteComic` |
| `store.ts` | `useComicStore`: текущий комикс, загрузка, CRUD, публикация |
| `pages/HomePage.vue` | Главная: featured, популярное, новинки, «продолжить чтение», рулетка |
| `pages/ComicPage.vue` | Карточка: обложка, метаданные, рейтинг, главы, комментарии, действия автора |
| `pages/ComicEditPage.vue` | Редактирование существующего комикса |
| `pages/AddComicPage.vue` | Создание комикса |
| `components/ComicForm.vue` | Общая форма create/edit: title, description, year, type, tags, cover |
| `components/FeaturedHero.vue` | Большой герой-блок с переключением рекомендаций |

## API и данные

- Списки — `ListResponse<Comic>` (`data` + `meta`), коллекции — `CollectionResponse`.
- `ComicWriteInput`: `title`, `description`, `year` (строка), `type`,
  `status?`, `tagIds?`, `coverFile?`.
- `ComicsService.buildFormData`:
  - всегда отправляет `title/description/year/type`;
  - `tagIds === undefined` — не трогать теги; `[]` — отправить `tags[]=''` (очистить);
  - файл обложки — `cover_image`, без ручного `Content-Type`.
- Публикация — `PATCH /comics/{id}/publish`, не `PATCH /comics/{id}`.
- Удаление — soft delete на бэкенде; после успеха уводим на главную.

## Страницы

### Главная

- `loadHomeCollections()` в `catalog/store.ts` параллельно грузит featured/popular/newest.
- `FeaturedHero` — первый featured, кнопка «Читать» ведёт в первую главу (если есть).
- `ContinueReading` — отдельная фича прогресса; показывается только авторизованным.
- «Случайный комикс» — `comicsService.getRandomComic()` (случайный из топ-50 по рейтингу).
- Карточки — `shared/components/ComicCard.vue`.

### Карточка комикса

- `comicStore.loadComic(id)` + `chaptersStore.loadChapters(id)`.
- Композиция фич на уровне страницы: `RatingWidget`, `CommentsSection`, `ChaptersList`.
- `canManage` — admin или writer, являющийся автором; бэкенд всё равно проверяет права.
- Кнопка «Читать» disabled, если `has_chapters=false`.
- Удаление/публикация — через `$q.dialog`/уведомления, после успеха обновляем состояние.

### Форма

- `ComicForm` не знает о create/edit: получает `initial`, `busy`, `errorMessage`,
  эмитит `submit(ComicWriteInput)`.
- Теги — `q-select` с `emit-value map-options`, иначе в модель попадут объекты,
  а в FormData — `[object Object]`.
- Превью обложки — `URL.createObjectURL`, отзыв при замене/unmount.
- Редактирование монтирует форму с `:key="comic.id"`, чтобы сбросить локальное
  состояние при смене комикса.

## SOLID/границы

- API и стор не импортируют Vue-компоненты других фич.
- `ComicPage` — композиционный слой: может подключать reader/comments/ratings.
- Общие `Comic`, `ComicWriteInput`, `ListResponse` — в `shared/types`/`api`.
- Не добавляйте логику комментариев/оценок в `comics/store.ts`.

## Грабли

- `Comic.id` — число; route-параметры — строки, приводите через `String(id)`.
- `author` может быть `null` (удалённый пользователь) — используйте `?.`.
- `first_chapter`/`last_chapter` могут быть `null`.
- Не отправляйте `status` из формы редактирования, если не хотите менять статус:
  поле необязательное.
- Бэкенд валидирует год 1900…(текущий+1), тип и теги; ошибки приходят в
  `ApiError.userMessage`/`fields`.
- После создания/редактирования обложка обрабатывается на бэкенде; URL приходит
  в `cover_image` — не собирайте его вручную.
- При удалении комикса главы/страницы не удаляются каскадно (soft delete) — это
  поведение бэкенда, не «баг» формы.
