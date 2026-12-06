# AGENTS.md — `src/shared`

Общие компоненты, layout, типы и визуальные примитивы, которые используют все фичи.

## Файлы

| Путь | Назначение |
|---|---|
| `components/AppHeader.vue` | Шапка: логотип, навигация, поиск, тема, профиль, мобильное меню |
| `components/AppFooter.vue` | Подвал |
| `components/MobileNav.vue` | Нижняя навигация (<1100px) |
| `components/ComicBackdrop.vue` | Фиксированный авторский фон (SVG/CSS) |
| `components/ComicCard.vue` | Карточка комикса для каталога/главной |
| `layouts/MainLayout.vue` | Оболочка: фон, skip-link, header, main, footer, mobile nav; инициализация auth/theme |
| `types/*` | Общие DTO и контракты API |

## Композиция и границы

- `shared/components` **не содержит бизнес-логики**: только отображение, события,
  навигация и композиция виджетов.
- Исключение — оболочка приложения: `AppHeader` подключает `features/search`
  (`GlobalSearch`) и `features/theme` (`ThemeToggle`), `MainLayout` — auth/theme
  сторы. Это композиционный слой, не переносите сюда работу с API.
- `ComicCard` принимает `Comic` и не знает, откуда он пришёл.
- Общие типы (`Comic`, `User`, `PageMeta`, `ListResponse`, `ApiError`) живут только
  здесь; не дублируйте их в фичах.

## Layout и z-index

- `ComicBackdrop` — `position: fixed; z-index: 0`.
- `app-main`, footer — `z-index: 1`; header — `z-index: 100`; mobile nav — `90`.
- `<main id="main-content" tabindex="-1">` — цель skip-link.
- Страницы **не** используют `q-page` (нет `q-layout`); это обычные `<div>` внутри
  `app-main`.
- На мобильных `app-main` имеет нижний отступ под fixed mobile nav.

## AppHeader

- Логотип — ссылка на `home`.
- Навигация: Главная, Каталог, Популярное (`/catalog?sort=popular`), Новинки.
- `GlobalSearch` — живой поиск; на мобильных — overlay.
- `ThemeToggle` — системная/светлая/тёмная тема.
- Пользователь: аватар + меню (профиль, новый комикс для writer/admin, выход).
- Гость: «Войти» и «Регистрация»; на мобильных — через меню/нижнюю навигацию.
- `aria-label` у иконок-кнопок; меню закрывается `v-close-popup`.

## ComicCard

- `router-link` на карточку комикса; `aria-label`.
- Обложка 3:4, ленивая загрузка, рейтинг, статус черновика, прогресс.
- Заголовок обрезается 2 строками; описание — 2 строками; теги — первые 2.
- Не добавляйте сюда кнопки редактирования/удаления — это делает страница комикса.

## Типы

- `api.ts`: `ApiError`, `PageMeta`, `ListResponse<T>`, `CollectionResponse<T>`,
  `ErrorResponse`.
- `comic.ts`: `Comic`, `Chapter`, `Page`, `Tag`, `ComicRef`, `ChapterRef`,
  `ReadingProgress` — в `progress.ts`.
- `ai.ts`: `AiStatus`, `TagSuggestion`, `TagSuggestionsResponse`, `AiAutotagRun`,
  `AutotagStart`, `AcceptedTagSuggestion`.
- `user.ts`, `authorize.ts`, `comment.ts`, `rating.ts`, `progress.ts`.
- Включён `exactOptionalPropertyTypes`: опциональные поля, куда реально пишется
  `undefined`, объявляйте `?: T | undefined`.

## Стили

- Только токены из `src/css/app.scss`; не хардкодьте цвета.
- Классы `.glass-panel`, `.btn-accent`, `.btn-ghost`, `.chip`, `.content-width`.
- Для прозрачности обязателен fallback (`@supports`, `prefers-reduced-transparency`).
- Все интерактивные элементы — минимум 44px по высоте, видимый `:focus-visible`.

## Грабли

- Не импортируйте `features/*/pages` из shared-компонентов.
- Не используйте `q-page`/`q-layout` без необходимости — приложение уже имеет
  собственный layout.
- Не задавайте `backdrop-filter` без fallback: в части браузеров фон станет прозрачным.
- `ComicCard` — ссылка, не вкладывайте в неё кнопки/ссылки.
- `AppHeader` sticky; не добавляйте ему `fixed`, иначе поедет отступ контента.
