# AGENTS.md — фича `theme`

Две темы, системная настройка, переключатель и дизайн-токены.

## Файлы

- `themeStore.ts` — режим, isDark, инициализация, переключение.
- `ThemeToggle.vue` — круглая `q-btn` + `q-menu`.
- `src/css/app.scss` — токены, шрифты, glass, кнопки, a11y.
- `src/shared/components/ComicBackdrop.vue` — авторский фон.

## Режимы

- `system` (по умолчанию, `prefers-color-scheme`), `light` (бумага), `dark` (тушь).
- `localStorage['webcomics-theme']`; `data-theme` на `<html>`, `color-scheme`,
  Quasar `Dark.set`.
- `ThemeToggle`: три пункта `menuitemradio`, галочка, `aria-expanded`; focus-ring
  `outline-offset: 1px; border-radius: 50%`.

## Токены

`--bg`, `--surface*`, `--text*`, `--accent*`, `--border*`, `--shadow*`,
`--radius-*`, `--font-*`. Цвета — только через токены; `white`/`#1d1d1d` в
компонентах ломают одну из тем.

## Шрифты

Bangers — латиница; Russo One — кириллица (fallback в `--font-display`);
Manrope — текст. Только `@fontsource`, без CDN.

## Грабли

- `initialize()` вызывать один раз; `matchMedia`-обработчик не дублировать.
- `Dark.set()` требует плагина `Dark`.
- `prefers-reduced-transparency` отключает `backdrop-filter`;
  `prefers-reduced-motion` — анимации.
- `color-mix()` требует fallback для критичных фонов.
- Не добавляй цвета в scoped-стили — расширяй токены.
