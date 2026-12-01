import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type {
  ReadingProgress,
  ReadingProgressInput,
  ReadingProgressItem,
} from 'src/shared/types/progress';
import { progressService } from 'src/features/progress/api';

export const useProgressStore = defineStore('progress', () => {
  const items = ref<Array<ReadingProgressItem>>([]);
  const currentPage = ref(1);
  const pagesCount = ref(1);
  const loading = ref(false);
  const saving = ref(false);
  const errorMessage = ref('');

  async function loadList(page = 1) {
    loading.value = true;
    errorMessage.value = '';
    try {
      const result = await progressService.list(page, 20);
      items.value = result.data;
      currentPage.value = result.meta.current_page;
      pagesCount.value = result.meta.last_page;
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      items.value = [];
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function saveProgress(
    comicId: number | string,
    chapterId: number | string,
    input: ReadingProgressInput,
  ): Promise<ReadingProgress | null> {
    saving.value = true;
    try {
      return await progressService.save(comicId, chapterId, input);
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return null;
    } finally {
      saving.value = false;
    }
  }

  async function getByComic(comicId: number | string) {
    try {
      return await progressService.getByComic(comicId);
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return null;
    }
  }

  function reset() {
    items.value = [];
    errorMessage.value = '';
  }

  return {
    items,
    currentPage,
    pagesCount,
    loading,
    saving,
    errorMessage,
    loadList,
    saveProgress,
    getByComic,
    reset,
  };
});
