# AGENTS.md — фича `theme`

Две темы, системная настройка, переключатель и дизайн-токены.

## Файлы

| Файл | Назначение |
|---|---|
| `themeStore.ts` | `useThemeStore`: режим, `isDark`, инициализация, переключение |
| `ThemeToggle.vue` | Кнопка-меню: «как в системе», «светлая (бумага)», «тёмная (тушь)» |
| `src/css/app.scss` | Токены `html[data-theme='dark']` / `light`, шрифты, стекло, кнопки, a11y |
| `src/shared/components/ComicBackdrop.vue` | Авторский SVG/CSS-фон |

## Режимы

- `system` — по умолчанию, слушает `prefers-color-scheme` через `matchMedia`.
- `light` — газетная бумага: `--bg #f1e6d3`, текст `#2a2118`, акцент `#c62b2b`.
- `dark` — тушь: `--bg #080b12`, текст `#eae4d9`, акцент `#ff4d5a`.
- Выбор хранится в `localStorage['webcomics-theme']`; при ошибке storage — fallback.
- `document.documentElement.dataset.theme` + `color-scheme` + Quasar `Dark.set`.

## Дизайн-токены

Основные: `--bg`, `--bg-elevated`, `--surface`, `--surface-strong`, `--surface-solid`,
`--text`, `--text-strong`, `--text-muted`, `--accent`, `--accent-strong`,
`--accent-contrast`, `--accent-soft`, `--border`, `--border-strong`, `--shadow`,
`--shadow-soft`, `--halftone`, `--skel`, `--radius-*`, `--font-*`.

Не хардкодьте цвета: в светлой теме жёстко заданный `white`/`#1d1d1d` ломает контраст.

## Шрифты

- `Bangers` — латиница/логотип/цифры.
- `Russo One` — кириллица, fallback в `--font-display` (Bangers не содержит кириллицу).
- `Manrope Variable` — основной текст.
- Подключены через `@fontsource` в `app.scss`; не тяните Google Fonts CDN.

## Переключатель

- `ThemeToggle` — круглая `q-btn` + `q-menu` с тремя пунктами (`menuitemradio`,
  галочка выбранного); встроенной стрелки `q-btn-dropdown` больше нет.
- `aria-label` содержит текущую тему, у меню — `role="menu"`; `aria-expanded`
  привязан к `v-model` меню.
- Focus-ring ровный по кругу: `outline-offset: 1px`, `border-radius: 50%`
  (глобальный `:focus-visible` со смещением 3px для этой кнопки переопределён).
- Меню использует токены (`--surface-strong`), не белый фон.

## Грабли

- **Не вызывайте `initialize()` в нескольких местах без флага** — сторе есть
  `initialized`, но обработчик `matchMedia` добавляется один раз.
- `Dark.set()` требует плагина `Dark` в `quasar.config.ts`.
- Тема применяется до/после монтирования? Инициализация — в `MainLayout.onMounted`;
  если появятся SSR/предзагрузка, вынесите в boot и обеспечьте доступ к Pinia.
- `prefers-reduced-transparency` должен отключать `backdrop-filter`.
- `color-mix()` не работает в старых браузерах; для критичных фонов оставляйте
  обычный цвет.
- Токены должны сохранять контраст текста на стекле; проверяйте оба режима.
- Не добавляйте цвета прямо в scoped-стили компонентов — расширяйте токены.
