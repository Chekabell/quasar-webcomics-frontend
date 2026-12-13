import type { Chapter } from 'src/shared/types/comic';

export type PagesStatus = Chapter['pages_status'];

/**
 * Контракт бэкенда: POST/PUT главы отвечает 201, а асинхронная обработка
 * видна по `pages_status`. HTTP-код (201/202) не влияет на опрос — только статус.
 */
export const PAGES_POLL_INTERVAL_MS = 2000;
export const PAGES_POLL_MAX_ATTEMPTS = 60;

/** pending и processing — ещё не финальные статусы, их нужно опрашивать. */
export function isPagesProcessing(
  status: PagesStatus | null | undefined,
): boolean {
  return status === 'pending' || status === 'processing';
}

export function pagesStatusLabel(status: PagesStatus): string {
  switch (status) {
    case 'pending':
      return 'В очереди';
    case 'processing':
      return 'Обработка';
    case 'failed':
      return 'Ошибка';
    default:
      return '';
  }
}

export function pagesStatusColor(
  status: PagesStatus,
): 'negative' | 'positive' | 'warning' {
  switch (status) {
    case 'failed':
      return 'negative';
    case 'ready':
      return 'positive';
    default:
      return 'warning';
  }
}
