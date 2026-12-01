# AGENTS.md — фича `catalog`

Каталог комиксов с фильтрами и URL-состоянием, справочник тегов, коллекции главной.

## Файлы

| Файл | Назначение |
|---|---|
| `store.ts` | `useComicsStore`: каталог, фильтры, пагинация, featured/popular/newest |
| `tagsStore.ts` | `useTagsListStore`: кэш тегов (загружается один раз) |
| `api.ts` | `TagsService.getTags()` |
| `pages/CatalogPage.vue` | Страница `/catalog`: герой, фильтры, сетка, пагинация, drawer |
| `components/FilterSidebar.vue` | Форма фильтров: поиск, сортировка, тип, годы, теги, черновики |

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

## API

`GET /comics` с параметрами; ответ `{ data, meta }`. Теги — `GET /tags` → `{ data }`.
Несколько тегов на бэкенде объединяются по **AND**.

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
