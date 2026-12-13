import { api } from 'src/boot/axios';
import type { CollectionResponse } from 'src/shared/types/api';
import type { Tag } from 'src/shared/types/comic';

/** Данные создания/редактирования тега (только для admin). */
export interface TagWriteInput {
  title: string;
  description: string;
}

interface TagResponse {
  data: Tag;
}

/** HTTP-клиент справочника тегов. */
export class TagsService {
  async getTags(): Promise<Array<Tag>> {
    const { data } = await api.get<CollectionResponse<Tag>>('/tags');
    return data.data;
  }

  /** POST /tags — admin. Дубликат названия вернёт 409. */
  async createTag(input: TagWriteInput): Promise<Tag> {
    const { data } = await api.post<TagResponse>('/tags', input);
    return data.data;
  }

  /** PUT /tags/{id} — admin. 404/409 — тег не найден или дубликат. */
  async updateTag(id: number, input: TagWriteInput): Promise<Tag> {
    const { data } = await api.put<TagResponse>(`/tags/${id}`, input);
    return data.data;
  }

  /** DELETE /tags/{id} — admin. 409 — тег используется в комиксах. */
  async deleteTag(id: number): Promise<void> {
    await api.delete(`/tags/${id}`);
  }
}

export const tagsService = new TagsService();
