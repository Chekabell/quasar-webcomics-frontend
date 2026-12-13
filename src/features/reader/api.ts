import { api } from 'src/boot/axios';
import type { ListResponse } from 'src/shared/types/api';
import type { Chapter, Page } from 'src/shared/types/comic';

export interface ChapterWriteInput {
  title: string;
  number: number;
  decimal?: number | null | undefined;
  zip?: Blob | undefined;
}

/** HTTP-клиент глав и страниц. */
export class ChaptersService {
  async getChapters(
    comicId: number | string,
    page = 1,
    perPage = 20,
  ): Promise<ListResponse<Chapter>> {
    const { data } = await api.get<ListResponse<Chapter>>(
      `/comics/${comicId}/chapters`,
      { params: { page, per_page: perPage } },
    );
    return data;
  }

  async getChapter(
    comicId: number | string,
    chapterId: number | string,
  ): Promise<Chapter> {
    const { data } = await api.get<Chapter>(
      `/comics/${comicId}/chapters/${chapterId}`,
    );
    return data;
  }

  async getPages(
    comicId: number | string,
    chapterId: number | string,
    page = 1,
    perPage = 100,
  ): Promise<ListResponse<Page>> {
    const { data } = await api.get<ListResponse<Page>>(
      `/comics/${comicId}/chapters/${chapterId}/pages`,
      { params: { page, per_page: perPage } },
    );
    return data;
  }

  /**
   * POST /comics/{id}/chapters — ответ 201. Если архив обрабатывается
   * асинхронно, `pages_status` в ответе будет `pending`: готовность страниц
   * определяется опросом главы, а не HTTP-кодом.
   */
  async createChapter(
    comicId: number | string,
    input: ChapterWriteInput,
  ): Promise<Chapter> {
    if (!input.zip) {
      throw new Error('Для новой главы нужен ZIP-архив');
    }
    const { data } = await api.post<Chapter>(
      `/comics/${comicId}/chapters`,
      this.buildFormData(input),
    );
    return data;
  }

  /**
   * Статус обработки нового архива проверяется только по `pages_status`
   * (pending/processing → ready/failed), а не по HTTP-коду ответа.
   */
  async updateChapter(
    comicId: number | string,
    chapterId: number | string,
    input: ChapterWriteInput,
  ): Promise<Chapter> {
    const { data } = await api.put<Chapter>(
      `/comics/${comicId}/chapters/${chapterId}`,
      this.buildFormData(input),
    );
    return data;
  }

  async deleteChapter(
    comicId: number | string,
    chapterId: number | string,
  ): Promise<void> {
    await api.delete(`/comics/${comicId}/chapters/${chapterId}`);
  }

  private buildFormData(input: ChapterWriteInput): FormData {
    const formData = new FormData();
    formData.append('title', input.title);
    formData.append('chapter_number', String(input.number));
    if (input.decimal != null) {
      formData.append('chapter_decimal', String(input.decimal));
    }
    if (input.zip) {
      formData.append('pages_zip', input.zip);
    }
    return formData;
  }
}

export const chaptersService = new ChaptersService();
