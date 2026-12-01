import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Comment, CommentInput } from 'src/shared/types/comment';
import { commentsService } from 'src/features/comments/api';

export const useCommentsStore = defineStore('comments', () => {
  const comments = ref<Array<Comment>>([]);
  const replies = ref<Record<number, Array<Comment>>>({});
  const currentPage = ref(1);
  const pagesCount = ref(1);
  const perPage = ref(10);
  const loading = ref(false);
  const loadingReplies = ref<number | null>(null);
  const errorMessage = ref('');

  async function loadComments(comicId: number | string, page = 1) {
    loading.value = true;
    errorMessage.value = '';
    try {
      const result = await commentsService.list(
        comicId,
        page,
        perPage.value,
      );
      comments.value = result.data;
      replies.value = {};
      currentPage.value = result.meta.current_page;
      pagesCount.value = result.meta.last_page;
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      comments.value = [];
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function loadReplies(comicId: number | string, commentId: number) {
    loadingReplies.value = commentId;
    try {
      replies.value[commentId] = await commentsService.replies(
        comicId,
        commentId,
      );
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    } finally {
      loadingReplies.value = null;
    }
  }

  async function addComment(
    comicId: number | string,
    input: CommentInput,
  ) {
    errorMessage.value = '';
    try {
      const comment = await commentsService.create(comicId, input);
      if (comment.parent_id) {
        const list = replies.value[comment.parent_id] ?? [];
        replies.value[comment.parent_id] = [...list, comment];
        const parent = comments.value.find(
          (item) => item.id === comment.parent_id,
        );
        if (parent) {
          parent.replies_count += 1;
        }
      } else {
        comments.value = [comment, ...comments.value];
      }
      return { success: true, data: comment };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function editComment(
    comicId: number | string,
    commentId: number,
    text: string,
  ) {
    errorMessage.value = '';
    try {
      const updated = await commentsService.update(
        comicId,
        commentId,
        text,
      );
      replace(updated);
      return { success: true, data: updated };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function deleteComment(
    comicId: number | string,
    commentId: number,
  ) {
    errorMessage.value = '';
    try {
      await commentsService.remove(comicId, commentId);
      // Бэкенд скрывает комментарий вместе с прямыми ответами.
      comments.value = comments.value.filter((item) => item.id !== commentId);
      delete replies.value[commentId];
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  function replace(updated: Comment) {
    const rootIndex = comments.value.findIndex(
      (item) => item.id === updated.id,
    );
    if (rootIndex >= 0) {
      comments.value.splice(rootIndex, 1, updated);
      return;
    }
    for (const parentId of Object.keys(replies.value)) {
      const list = replies.value[Number(parentId)] ?? [];
      const index = list.findIndex((item) => item.id === updated.id);
      if (index >= 0) {
        list.splice(index, 1, updated);
        return;
      }
    }
  }

  return {
    comments,
    replies,
    currentPage,
    pagesCount,
    perPage,
    loading,
    loadingReplies,
    errorMessage,
    loadComments,
    loadReplies,
    addComment,
    editComment,
    deleteComment,
  };
});
