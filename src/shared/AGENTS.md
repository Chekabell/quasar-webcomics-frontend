# AGENTS.md — `src/shared`

Общие компоненты, layout, типы и визуальные примитивы.

## Состав

`AppHeader` (логотип, навигация, поиск, тема, профиль, мобильное меню),
`AppFooter`, `MobileNav`, `ComicBackdrop`, `ComicCard`, `layouts/MainLayout`,
`types/*`.

## Границы

- `shared/components` без бизнес-логики: отображение, события, навигация.
- Оболочка (`AppHeader`, `MainLayout`) может подключать search/theme/auth как
  каркас; API-запросы сюда не переносить.
- `ComicCard` получает `Comic` и не знает источник.
- Общие типы (`Comic`, `User`, `PageMeta`, `ApiError`) — только здесь.

## Layout и header

- `ComicBackdrop` fixed z-index 0; main/footer 1; header 100; mobile nav 90.
- `<main id="main-content" tabindex="-1">` — цель skip-link.
- Страницы — `<div>` внутри `app-main`; **не** `q-page` (нет `q-layout`).
- Навигация: Главная, Каталог, «Мне повезёт»; в мобильном меню те же пункты.
- Профиль: аватар, профиль, новый комикс (writer/admin), теги (admin), выход.
- `aria-label` у иконок; меню закрываются `v-close-popup`.

## ComicCard и стили

`router-link` на комикс; обложка 3:4, рейтинг, черновик, прогресс; заголовок и
описание обрезаны; 2 тега. Не вкладывай кнопки/ссылки в ссылку.
Только токены `app.scss`; `.glass-panel`, `.btn-accent`, `.btn-ghost`, `.chip`,
`.content-width`. Прозрачность — с fallback; интерактив ≥44px, видимый focus.

## Грабли

- Не импортируй `features/*/pages` из shared.
- `q-page` без `q-layout` даёт пустой экран.
- `backdrop-filter` без fallback делает фон прозрачным.
- `AppHeader` sticky; не делай fixed.
- `exactOptionalPropertyTypes`: `?: T | undefined`, если пишешь `undefined`.
