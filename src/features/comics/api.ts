import { api } from 'src/boot/axios';
import type { CollectionResponse, ListResponse } from 'src/shared/types/api';
import type {
  AcceptedTagSuggestion,
  AiStatus,
  AutotagStart,
  TagSuggestion,
  TagSuggestionsResponse,
} from 'src/shared/types/ai';
import type { Comic } from 'src/shared/types/comic';

export interface ComicListParams {
  page?: number | undefined;
  per_page?: number | undefined;
  status?: 'draft' | 'published' | undefined;
  type?: string | undefined;
  year_min?: number | undefined;
  year_max?: number | undefined;
  tags?: Array<number> | undefined;
  search?: string | undefined;
  sort?: string | undefined;
}

export interface ComicWriteInput {
  title: string;
  description: string;
  year: string;
  type: string;
  status?: 'draft' | 'published' | undefined;
  tagIds?: Array<number> | undefined;
  coverFile?: Blob | undefined;
}

/** HTTP-клиент каталога и CRUD комиксов. */
export class ComicsService {
  async getFeatured(limit = 10): Promise<Array<Comic>> {
    const { data } = await api.get<CollectionResponse<Comic>>(
      '/comics/featured',
      { params: { limit } },
    );
    return data.data;
  }

  async getPopular(limit = 10): Promise<Array<Comic>> {
    const { data } = await api.get<CollectionResponse<Comic>>('/comics/popular', {
      params: { limit },
    });
    return data.data;
  }

  async getNewest(limit = 10): Promise<Array<Comic>> {
    const { data } = await api.get<CollectionResponse<Comic>>('/comics/newest', {
      params: { limit },
    });
    return data.data;
  }

  async getRandomComic(): Promise<Comic | null> {
    const data = await this.getComics({ per_page: 50, sort: 'popular' });
    if (!data.data.length) {
      return null;
    }
    return data.data[Math.floor(Math.random() * data.data.length)] ?? null;
  }

  async getComics(params: ComicListParams): Promise<ListResponse<Comic>> {
    const { data } = await api.get<ListResponse<Comic>>('/comics', { params });
    return data;
  }

  async getComic(id: number | string): Promise<Comic> {
    const { data } = await api.get<Comic>(`/comics/${id}`);
    return data;
  }

  async createComic(input: ComicWriteInput): Promise<Comic> {
    const { data } = await api.post<Comic>(
      '/comics',
      this.buildFormData(input),
    );
    return data;
  }

  async updateComic(
    id: number | string,
    input: ComicWriteInput,
  ): Promise<Comic> {
    const { data } = await api.put<Comic>(
      `/comics/${id}`,
      this.buildFormData(input),
    );
    return data;
  }

  async publishComic(id: number | string): Promise<Comic> {
    const { data } = await api.patch<Comic>(`/comics/${id}/publish`);
    return data;
  }

  async deleteComic(id: number | string): Promise<void> {
    await api.delete(`/comics/${id}`);
  }

  /** Статус AI-слоя: включён ли провайдер. */
  async getAiStatus(): Promise<AiStatus> {
    const { data } = await api.get<{ data: AiStatus }>('/ai/status');
    return data.data;
  }

  /** Запуск прогона автотегирования; 202 — прогон создан в фоне. */
  async requestAutotag(id: number | string): Promise<AutotagStart> {
    const { data } = await api.post<{ data: AutotagStart }>(
      `/comics/${id}/autotag`,
    );
    return data.data;
  }

  /** Подсказки тегов и статус последнего прогона. */
  async getTagSuggestions(
    id: number | string,
  ): Promise<TagSuggestionsResponse> {
    const { data } = await api.get<TagSuggestionsResponse>(
      `/comics/${id}/tag-suggestions`,
    );
    return data;
  }

  /** Принять подсказку: возвращает подсказку и тег для формы. */
  async acceptTagSuggestion(
    comicId: number | string,
    suggestionId: number | string,
  ): Promise<AcceptedTagSuggestion> {
    const { data } = await api.post<{ data: AcceptedTagSuggestion }>(
      `/comics/${comicId}/tag-suggestions/${suggestionId}/accept`,
    );
    return data.data;
  }

  /** Отклонить подсказку: история сохраняется на бэкенде. */
  async rejectTagSuggestion(
    comicId: number | string,
    suggestionId: number | string,
  ): Promise<TagSuggestion> {
    const { data } = await api.post<{ data: TagSuggestion }>(
      `/comics/${comicId}/tag-suggestions/${suggestionId}/reject`,
    );
    return data.data;
  }

  private buildFormData(input: ComicWriteInput): FormData {
    const formData = new FormData();
    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('year', input.year);
    formData.append('type', input.type);
    if (input.status) {
      formData.append('status', input.status);
    }
    if (input.tagIds !== undefined) {
      if (input.tagIds.length === 0) {
        // Пустое значение — явная команда «очистить теги».
        formData.append('tags[]', '');
      } else {
        input.tagIds.forEach((tagId) =>
          formData.append('tags[]', String(tagId)),
        );
      }
    }
    if (input.coverFile) {
      formData.append('cover_image', input.coverFile);
    }
    return formData;
  }
}

export const comicsService = new ComicsService();
