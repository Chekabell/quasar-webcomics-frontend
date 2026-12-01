# AGENTS.md — `src/stores`

Здесь остаётся только **Pinia bootstrap** (`index.ts`). Все прикладные сторы живут
в `src/features/<feature>/store.ts` (или `tagsStore.ts` в каталоге).

## `index.ts`

- Создаёт `createPinia()`, регистрирует плагин (если появится) и экспортирует
  `store` для Quasar.
- Quasar автоматически подключает `src/stores/index.ts`; не переименовывайте без
  настройки `sourceFiles.store` в `quasar.config.ts`.

## Правила для сторов

1. Один стор — один агрегат/фича (`auth`, `comic`, `catalog`, `reader`, `comments`,
   `ratings`, `progress`, `theme`).
2. Стор не импортирует Vue-компоненты и не работает с DOM (кроме theme store).
3. HTTP — через `features/<feature>/api.ts`; стор отвечает за состояние, гонки,
   ошибки и оптимистичные обновления.
4. Возвращайте `{ success, data/error }` для мутаций, чтобы UI показывал уведомления.
5. Не дублируйте данные между сторами без необходимости; общие сущности — в
   `shared/types`.

## Грабли

- Не создавайте «god store» на всё приложение.
- Не храните формы в сторах, если они нужны одной странице — используйте локальные
  `reactive` (пример: `ComicForm`).
- `localStorage` — только для auth token/theme; прогресс и настройки каталога
  живут в API/URL.
- При logout сбрасывайте зависимые сторы (`progressStore.reset` и т.п.).
