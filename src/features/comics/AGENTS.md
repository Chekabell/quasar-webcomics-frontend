# AGENTS.md — фича `comics`

Главная, карточка комикса, создание/редактирование/удаление, featured-герой.

## Файлы

- `api.ts` — `ComicsService`: коллекции, random, getComics/getComic, CRUD, publish.
- `store.ts` — `useComicStore`: текущий комикс, загрузка, CRUD, публикация.
- `pages/HomePage.vue`, `ComicPage.vue`, `ComicEditPage.vue`, `AddComicPage.vue`.
- `components/ComicForm.vue`, `FeaturedHero.vue`.

## API

- Списки — `ListResponse<Comic>` (`data` + `meta`), коллекции — `data`.
- `ComicWriteInput`: title, description, year (строка), type, status?, tagIds?,
  coverFile?. `tagIds === undefined` — не менять, `[]` — очистить.
- FormData: `cover_image`, `tags[]`, без ручного `Content-Type`.
- Публикация — `PATCH /comics/{id}/publish`; удаление — soft delete, после успеха
  уводим на главную. Бэкенд каскадно прячет главы/страницы, файлы сохраняет.
- Несколько тегов в каталоге — **OR**.

## Страницы

- Главная: featured/popular/newest через `catalog/store.ts`; «Мне повезёт» —
  `getRandomComic()` (топ-50 по рейтингу), «Продолжить чтение» — progress.
- Карточка: `comicStore.loadComic` + `chaptersStore.loadChapters`; композиция
  RatingWidget/CommentsSection/ChaptersList; «Читать» disabled без глав.
- Форма: `ComicForm` эмитит `submit(ComicWriteInput)`; теги — `q-select` с
  `emit-value map-options`; превью обложки освобождать; edit монтируется с key.
- Удаление/публикация — `$q.dialog`/уведомления и обновление состояния.

## Границы

- API/стор не импортируют Vue-компоненты других фич.
- `ComicPage` — композиционный слой; комментарии/оценки живут в своих фичах.
- Общие `Comic`, `ComicWriteInput`, `ListResponse` — в `shared`.

## Грабли

- `Comic.id` — число, route-параметры — строки.
- `author`, `first_chapter`, `last_chapter` могут быть `null`.
- Не отправляй `status`, если не хочешь менять статус.
- URL обложки приходит в `cover_image`; не собирай вручную.
