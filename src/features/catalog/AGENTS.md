# AGENTS.md — фича `catalog`

Каталог с фильтрами и URL-состоянием, теги, коллекции главной.

## Файлы

- `store.ts` — `useComicsStore`: каталог, фильтры, пагинация, featured/popular/newest.
- `tagsStore.ts` — `useTagsListStore`: кэш тегов и admin-CRUD.
- `api.ts` — `TagsService`.
- `pages/CatalogPage.vue`, `components/FilterSidebar.vue`, `TagAdminDialog.vue`.

## Состояние

- `filters`: search, type, yearMin/Max, tagIds, sort, showDrafted; `currentPage`,
  `pagesCount`, `perPage`, loading/error.
- `setFilters` сбрасывает страницу; `loadHomeCollections` грузит три коллекции.
- URL-параметры: search, type, year_min/max, tags (запятая), sort, status, page.
  `readQuery`/`buildQuery`/`normalize` защищают от цикла watch → replace.
- Несколько тегов на бэкенде — **OR** (любой из), не AND.

## Теги

- `tagsStore.loadTags(force)` кэширует; `loadError` — только ошибка загрузки.
- Мутации (`createTag/updateTag/deleteTag`) при успехе сразу обновляют `tags`;
  ошибку возвращают вызывающему, **не** записывают в `loadError` — иначе список
  исчезнет под баннером.
- `TagAdminDialog` в меню профиля admin: usage_count, create/edit, удаление через
  `$q.dialog`; 409 «Тег используется» — ожидаемый конфликт, показывай `userMessage`.
- API: `POST /tags` 201, `PUT /tags/{id}` 200, `DELETE` 204; `Tag` содержит
  `id,title,description,usage_count`.

## UI

- Sidebar sticky; на `<1000px` — `q-dialog` справа; сетка auto-fill 215px.
- Скелетоны 8 карточек; черновики — только writer/admin; `ComicCard` из shared.

## Грабли

- `readQuery` вызывает `setFilters` (сброс страницы), затем `loadPage(page)` —
  не переставляй.
- `q-select` тегов — `emit-value map-options`, иначе объекты вместо id.
- Не храни фильтры только в URL: страница и drawer используют один стор.
- `loading` не должен сбрасывать фильтры.
- `Tag.description`/`usage_count` обязательны в типе.
