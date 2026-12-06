# AGENTS.md — фича `comics`

Главная, каталог-карточка комикса, создание/редактирование/удаление, featured-герой.

## Файлы

| Файл | Назначение |
|---|---|
| `api.ts` | `ComicsService`: `getFeatured`, `getPopular`, `getNewest`, `getRandomComic`, `getComics`, `getComic`, `createComic`, `updateComic`, `publishComic`, `deleteComic`; AI: `getAiStatus`, `requestAutotag`, `getTagSuggestions`, `acceptTagSuggestion`, `rejectTagSuggestion` |
| `store.ts` | `useComicStore`: текущий комикс, загрузка, CRUD, публикация, подсказки AI-тегов |
| `pages/HomePage.vue` | Главная: featured, популярное, новинки, «продолжить чтение», рулетка |
| `pages/ComicPage.vue` | Карточка: обложка, метаданные, рейтинг, главы, комментарии, действия автора |
| `pages/ComicEditPage.vue` | Редактирование существующего комикса |
| `pages/AddComicPage.vue` | Создание комикса |
| `components/ComicForm.vue` | Общая форма create/edit: title, description, year, type, tags, cover |
| `components/AiTagSuggestions.vue` | Блок «AI-теги»: кнопка «Предложить», чипы с confidence/reason, ✓/×, «Принять все» |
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

### AI-теги

- `AiTagSuggestions` встраивается в `ComicForm`; в create-режиме кнопки нет — только
  подсказка, что AI-теги доступны в режиме редактирования (AddComicPage уводит на
  карточку комикса, дальше — «Редактировать»).
- На монтировании — `GET /ai/status`; при `enabled:false` блок не показывается.
- «Предложить» → `POST /comics/{id}/autotag` (202) → polling `GET /comics/{id}/tag-suggestions`
  каждые 1–2 с до `ready/failed` или unmount.
- Чип: название тега, confidence (проценты), reason (tooltip/под текстом); ✓ — accept,
  × — reject; «Принять все» — последовательные accept.
- Accept возвращает `tag`; добавьте его id в модель тегов формы, если его там ещё нет.
- Ошибки — нейтральные: `409` «уже выполняется», `422` «AI выключен», сеть —
  «не удалось получить подсказки»; форма при этом остаётся рабочей.
- Никакого автоприменения: теги меняются только действием пользователя.
- `404/409` при accept/reject — терминальные: чип убирается, фокус переводится на
  статус (не в `body`).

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
- Polling AI-подсказок останавливайте в `onUnmounted` и на `ready/failed`; иначе
  таймер переживёт форму и продолжит дёргать API.
- «Принять все» не должно падать на первом `409/404` — обработайте ошибку по одной
  подсказке и продолжите остальные.
