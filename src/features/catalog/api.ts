import { api } from 'src/boot/axios';
import type { CollectionResponse } from 'src/shared/types/api';
import type { Tag } from 'src/shared/types/comic';

/** HTTP-клиент справочника тегов. */
export class TagsService {
  async getTags(): Promise<Array<Tag>> {
    const { data } = await api.get<CollectionResponse<Tag>>('/tags');
    return data.data;
  }
}

export const tagsService = new TagsService();
