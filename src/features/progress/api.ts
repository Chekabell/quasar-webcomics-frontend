import { api } from 'src/boot/axios';
import type { ApiError, ListResponse } from 'src/shared/types/api';
import type {
  ReadingProgress,
  ReadingProgressInput,
  ReadingProgressItem,
} from 'src/shared/types/progress';

/** HTTP-клиент прогресса чтения. */
export class ProgressService {
  async save(
    comicId: number | string,
    chapterId: number | string,
    input: ReadingProgressInput,
  ): Promise<ReadingProgress> {
    const { data } = await api.put<ReadingProgress>(
      `/comics/${comicId}/chapters/${chapterId}/reading-progress`,
      input,
    );
    return data;
  }

  /** Возвращает null, если прогресса по комиксу ещё нет (404). */
  async getByComic(
    comicId: number | string,
  ): Promise<ReadingProgress | null> {
    try {
      const { data } = await api.get<ReadingProgress>(
        `/comics/${comicId}/reading-progress`,
      );
      return data;
    } catch (error) {
      if ((error as ApiError).status === 404) {
        return null;
      }
      throw error;
    }
  }

  async list(
    page = 1,
    perPage = 20,
  ): Promise<ListResponse<ReadingProgressItem>> {
    const { data } = await api.get<ListResponse<ReadingProgressItem>>(
      '/reading-progress',
      { params: { page, per_page: perPage } },
    );
    return data;
  }
}

export const progressService = new ProgressService();
