# AGENTS.md — фича `search`

Глобальный поиск в шапке: живой dropdown, клавиатура, переход в каталог.

## Файл

`GlobalSearch.vue` — самодостаточный; использует `features/comics/api.ts`
(`GET /comics?search=&per_page=6&sort=newest`).

## Поведение

- Debounce 250 мс; запрос при длине ≥ 2; `requestId` защищает от гонки.
- Результат: обложка, название, тип, год, рейтинг.
- Клик/Enter — `/comics/{id}`; Enter без выбора — `/catalog?search=`.
- ↑/↓, Escape, клик вне; смена маршрута закрывает dropdown.
- На мобильных — overlay выше шапки.

## Доступность

`role="search"`, `combobox`, `aria-expanded`, `aria-controls`,
`aria-activedescendant`; список — `listbox`, элементы — `option`; иконки скрыты.

## Грабли

- Не запрашивай на каждый символ — только debounce.
- Не показывай результаты для <2 символов.
- Не импортируй `catalog/store`: поиск не меняет фильтры каталога.
- При переходе в каталог сохраняй только `search`.
- `aria-activedescendant` без выбора — пустая строка, не `undefined`.
