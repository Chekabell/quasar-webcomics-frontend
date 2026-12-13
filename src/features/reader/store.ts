import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Chapter } from 'src/shared/types/comic';
import {
  chaptersService,
  type ChapterWriteInput,
} from 'src/features/reader/api';

export const useChaptersStore = defineStore('chapters', () => {
  const chapters = ref<Array<Chapter>>([]);
  const comicId = ref<string>('');
  const currentPage = ref(1);
  const pagesCount = ref(1);
  const perPage = ref(10);
  const loading = ref(false);
  const errorMessage = ref('');

  function upsert(chapter: Chapter) {
    const index = chapters.value.findIndex((item) => item.id === chapter.id);
    if (index >= 0) {
      chapters.value.splice(index, 1, chapter);
    } else {
      chapters.value.unshift(chapter);
    }
  }

  async function loadChapters(comicIdValue: number | string, page = 1) {
    comicId.value = String(comicIdValue);
    loading.value = true;
    errorMessage.value = '';
    try {
      const result = await chaptersService.getChapters(
        comicIdValue,
        page,
        perPage.value,
      );
      chapters.value = result.data;
      currentPage.value = result.meta.current_page;
      pagesCount.value = result.meta.last_page;
      return { success: true, data: result };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      chapters.value = [];
      pagesCount.value = 1;
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function getPage(page: number) {
    if (!comicId.value) {
      return;
    }
    await loadChapters(comicId.value, page);
  }

  async function createChapter(
    comicIdValue: number | string,
    input: ChapterWriteInput,
  ) {
    errorMessage.value = '';
    try {
      const chapter = await chaptersService.createChapter(comicIdValue, input);
      upsert(chapter);
      return { success: true, data: chapter };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function updateChapter(
    comicIdValue: number | string,
    chapterId: number | string,
    input: ChapterWriteInput,
  ) {
    errorMessage.value = '';
    try {
      const chapter = await chaptersService.updateChapter(
        comicIdValue,
        chapterId,
        input,
      );
      upsert(chapter);
      return { success: true, data: chapter };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function deleteChapter(
    comicIdValue: number | string,
    chapterId: number | string,
  ) {
    errorMessage.value = '';
    try {
      await chaptersService.deleteChapter(comicIdValue, chapterId);
      chapters.value = chapters.value.filter(
        (chapter) => chapter.id !== Number(chapterId),
      );
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  /**
   * Один шаг polling главы. null — очередной запрос не удался; вызывающий
   * компонент сам решает, продолжать ли ожидание и когда показать таймаут.
   */
  async function refreshChapter(
    comicIdValue: number | string,
    chapterId: number | string,
  ) {
    try {
      const chapter = await chaptersService.getChapter(
        comicIdValue,
        chapterId,
      );
      upsert(chapter);
      return chapter;
    } catch {
      return null;
    }
  }

  return {
    chapters,
    comicId,
    currentPage,
    pagesCount,
    perPage,
    loading,
    errorMessage,
    loadChapters,
    getPage,
    createChapter,
    updateChapter,
    deleteChapter,
    refreshChapter,
  };
});
