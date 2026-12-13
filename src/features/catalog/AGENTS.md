# AGENTS.md — фича `catalog`

Каталог комиксов с фильтрами и URL-состоянием, справочник тегов, коллекции главной.

## Файлы

| Файл | Назначение |
|---|---|
| `store.ts` | `useComicsStore`: каталог, фильтры, пагинация, featured/popular/newest |
| `tagsStore.ts` | `useTagsListStore`: кэш тегов, `createTag`/`updateTag`/`deleteTag` (admin) |
| `api.ts` | `TagsService`: `getTags`, `createTag`, `updateTag`, `deleteTag` |
| `pages/CatalogPage.vue` | Страница `/catalog`: герой, фильтры, сетка, пагинация, drawer |
| `components/FilterSidebar.vue` | Форма фильтров: поиск, сортировка, тип, годы, теги, черновики |
| `components/TagAdminDialog.vue` | Админ-диалог тегов: список с `usage_count`, create/edit, удаление |

## Состояние (`store.ts`)

- `comics`, `featured`, `popular`, `newest`, `homeLoading`.
- `filters`: `search`, `type`, `yearMin`, `yearMax`, `tagIds`, `sort`, `showDrafted`.
- `currentPage`, `pagesCount`, `perPage` (10), `loading`, `errorMessage`.
- `loadComics(page)` преобразует фильтры в `ComicListParams`:
  `per_page`, `page`, `status` (только draft), `type`, `year_min/max`, `tags`,
  `search`, `sort`.
- `setFilters(patch)` сбрасывает страницу на 1; `resetFilters()` очищает всё.
- `loadHomeCollections()` — параллельно featured/popular/newest для главной.
- `getPage(page)` — обёртка для `q-pagination`.

**Важно:** стор называется `useComicsStore`, но физически относится к каталогу
(`features/catalog/store.ts`); главная использует его для коллекций.

## Теги (`tagsStore.ts`)

- `tags`, `loading`, `errorMessage`; `loadTags(force)` кэширует ответ и грузит
  повторно при `force`.
- `createTag(input)`, `updateTag(id, input)`, `deleteTag(id)` вызывают
  `TagsService` и **сразу обновляют `tags`** — `FilterSidebar` и чипы каталога
  видят изменения без перезагрузки страницы.
- Ошибки (`409` — дубликат/тег используется, `403`, `404`) возвращаются как
  `{ success: false, error }`; UI берёт `ApiError.userMessage`.
- `TagWriteInput` — `{ title, description }`; состояние тегов не дублируется в
  компонентах, только в сторе.

## URL-состояние (`CatalogPage.vue`)

- Параметры: `search`, `type`, `year_min`, `year_max`, `tags` (через запятую),
  `sort`, `status=draft`, `page`.
- `readQuery()` заполняет фильтры; `buildQuery()` собирает обратно; `normalize()`
  сравнивает query, чтобы не было циклов `watch → replace → watch`.
- Любое изменение фильтра: `loadPage(1)` → после ответа `router.replace({ query })`.
- При переходе из шапки (`/catalog?sort=popular`) `watch(route.query)` перечитывает
  фильтры и загружает нужную страницу.
- Активные фильтры показываются чипами; удаление чипа вызывает `applyPatch`.
- Пустое состояние сбрасывает фильтры через `resetAll()`.

## UI

- Sidebar sticky на desktop; на `<1000px` скрыт, фильтры открываются в `q-dialog`
  position right (`catalog-filters-button`).
- Сетка `auto-fill minmax(215px, 1fr)`, на мобильных 2 колонки.
- Скелетоны — 8 карточек, пока `loading`.
- `ComicCard` — общий компонент из `shared/components`.
- Черновики видны только writer/admin (бэкенд всё равно ограничивает своими данными).
- `TagAdminDialog` живёт в шапке (меню профиля admin): `q-dialog` со списком тегов
  (`usage_count`), формой create/edit и удалением через `$q.dialog`; после мутаций
  стор обновляется, ошибки показываются из `ApiError.userMessage`.

## API

`GET /comics` с параметрами; ответ `{ data, meta }`. Теги — `GET /tags` → `{ data }`.
Несколько тегов на бэкенде объединяются по **AND**.

Админский CRUD тегов (только `role === 'admin'`):

| Метод | Тело | Ответ |
|---|---|---|
| `POST /tags` | `{ title, description }` | 201 `{ data: Tag }`, 409 — дубликат |
| `PUT /tags/{id}` | `{ title, description }` | 200 `{ data: Tag }`, 404/409 |
| `DELETE /tags/{id}` | — | 204, 409 — тег используется |

`Tag`: `{ id, title, description, usage_count }`.

## Грабли

- **`readQuery` вызывает `setFilters`, который сбрасывает `currentPage`**; после
  этого `loadPage(page)` восстанавливает страницу. Не переставляйте порядок.
- При синхронизации query сравнивайте нормализованные строки, а не объекты:
  порядок ключей может отличаться.
- `q-select` тегов обязан иметь `emit-value map-options`, иначе `tagIds` станут
  объектами `Tag`, а не числами.
- Не храните фильтры только в URL без стора: страница и drawer используют один стор.
- `showDrafted` не должен быть доступен читателю: проверяйте роль через auth store.
- `loading` блокирует сетку, но не сайдбар; не сбрасывайте фильтры во время запроса.
- `DELETE /tags/{id}` для используемого тега возвращает **409** — это ожидаемо,
  показывайте `userMessage`, не считайте ошибкой фронта.
- `Tag.description` и `Tag.usage_count` обязательны в типе: бэкенд всегда их отдаёт.
