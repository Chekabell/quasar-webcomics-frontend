import { api } from 'src/boot/axios';
import type { CollectionResponse, ListResponse } from 'src/shared/types/api';
import type { Comment, CommentInput } from 'src/shared/types/comment';

/** HTTP-клиент комментариев. */
export class CommentsService {
  async list(
    comicId: number | string,
    page = 1,
    perPage = 10,
  ): Promise<ListResponse<Comment>> {
    const { data } = await api.get<ListResponse<Comment>>(
      `/comics/${comicId}/comments`,
      { params: { page, per_page: perPage } },
    );
    return data;
  }

  async replies(
    comicId: number | string,
    commentId: number | string,
  ): Promise<Array<Comment>> {
    const { data } = await api.get<CollectionResponse<Comment>>(
      `/comics/${comicId}/comments/${commentId}/replies`,
    );
    return data.data;
  }

  async create(
    comicId: number | string,
    input: CommentInput,
  ): Promise<Comment> {
    const { data } = await api.post<Comment>(
      `/comics/${comicId}/comments`,
      input,
    );
    return data;
  }

  async update(
    comicId: number | string,
    commentId: number | string,
    text: string,
  ): Promise<Comment> {
    const { data } = await api.put<Comment>(
      `/comics/${comicId}/comments/${commentId}`,
      { text },
    );
    return data;
  }

  async remove(
    comicId: number | string,
    commentId: number | string,
  ): Promise<void> {
    await api.delete(`/comics/${comicId}/comments/${commentId}`);
  }
}

export const commentsService = new CommentsService();
