# AGENTS.md — фича `comments`

Комментарии к опубликованному комиксу: корни, ответы, редактирование, soft delete.

## Файлы

- `api.ts` — `CommentsService`: list/replies/create/update/remove.
- `store.ts` — `useCommentsStore`: корни, ответы по id, пагинация, мутации.
- `components/CommentsSection.vue`, `components/CommentItem.vue`.

## API

- `GET /comics/{comicId}/comments` → корни, `{data, meta}`.
- `GET .../comments/{id}/replies` → плоский `{data}`.
- `POST` — `{text, parent_id?}`; `PUT` — `{text}`; `DELETE` — soft delete.
- Бэкенд скрывает **всё поддерево** удалённого комментария и пересчитывает
  `comments_count`.
- Комментарии доступны только к published; черновик → 403.

## Состояние и UI

- `comments`, `replies[id]`, `perPage=10`, loading/error.
- `addComment` добавляет корень/ответ и увеличивает `replies_count`; `editComment`
  заменяет; `deleteComment` убирает корень и чистит `replies`.
- Формы корня/ответа, `maxlength=1000`; «Изменить» — автор, «Удалить» — автор/admin.
- Ответы раскрываются кнопкой «Ответы (n)»; смена комикса/статуса перезагружает.

## Границы

- Фича не знает о рейтингах/главах; только comments/api + auth.
- `CommentItem` презентационный: comment, currentUserId, isAdmin, события.
- Компоненты не вызывают Axios напрямую.

## Грабли

- UI показывает один уровень ответов, хотя бэкенд допускает ответ на ответ.
  Не углубляй рекурсию без изменения дизайна.
- После удаления корня бэкенд скрывает всё поддерево; локально лучше перезагрузить.
- `q-input type=textarea` рендерит `<textarea>`.
- Пустой текст отправлять нельзя; гости видят список, но не форму.
