# AGENTS.md — `src/stores`

Здесь только Pinia bootstrap (`index.ts`). Прикладные сторы — в
`src/features/<feature>/store.ts` (теги — `features/catalog/tagsStore.ts`).

## index.ts

`createPinia()` и экспорт `store` для Quasar. Не переименовывать без настройки
`sourceFiles.store` в `quasar.config.ts`.

## Правила

1. Один стор — одна фича (`auth`, `comic`, `catalog`, `reader`, `comments`,
   `ratings`, `progress`, `theme`).
2. Стор не импортирует Vue-компоненты; DOM — только theme.
3. HTTP — через `features/<feature>/api.ts`; стор отвечает за состояние, гонки,
   ошибки и обновления.
4. Мутации возвращают `{ success, data/error }`; UI показывает уведомления.
5. Общие сущности — в `shared/types`.

## Грабли

- Не создавай «god store».
- Формы одной страницы — локальный `reactive`, не стор.
- `localStorage` — только токены/тема; прогресс и фильтры — API/URL.
- При logout сбрасывай зависимые сторы.
