export interface ApiError extends Error {
  userMessage: string;
  status?: number;
  fields?: Record<string, string>;
}

/** Метаданные страницы в ответах Go-бэкенда. */
export interface PageMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  has_next: boolean;
  has_prev: boolean;
}

/** Ответ со списком и пагинацией: GET /comics, /chapters, /pages, ... */
export interface ListResponse<T> {
  data: Array<T>;
  meta: PageMeta;
}

/** Ответ-коллекция без пагинации: /comics/featured, /tags, /replies. */
export interface CollectionResponse<T> {
  data: Array<T>;
}

/** Тело ошибки Go-бэкенда. */
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}
