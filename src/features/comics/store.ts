import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Comic } from 'src/shared/types/comic';
import {
  comicsService,
  type ComicWriteInput,
} from 'src/features/comics/api';

export const useComicStore = defineStore('comic', () => {
  const comic = ref<Comic | null>(null);
  const comicId = ref<string>('');
  const loading = ref(false);
  const errorMessage = ref('');

  async function loadComic(id: number | string) {
    comicId.value = String(id);
    loading.value = true;
    errorMessage.value = '';
    try {
      comic.value = await comicsService.getComic(id);
      return { success: true, data: comic.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      comic.value = null;
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function createComic(input: ComicWriteInput) {
    errorMessage.value = '';
    try {
      comic.value = await comicsService.createComic(input);
      comicId.value = String(comic.value.id);
      return { success: true, data: comic.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function updateComic(id: number | string, input: ComicWriteInput) {
    errorMessage.value = '';
    try {
      comic.value = await comicsService.updateComic(id, input);
      comicId.value = String(comic.value.id);
      return { success: true, data: comic.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function publishComic() {
    if (!comic.value || comic.value.status === 'published') {
      return { success: true, data: comic.value };
    }
    errorMessage.value = '';
    try {
      comic.value = await comicsService.publishComic(comic.value.id);
      return { success: true, data: comic.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function deleteComic(id: number | string) {
    errorMessage.value = '';
    try {
      await comicsService.deleteComic(id);
      comic.value = null;
      comicId.value = '';
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  return {
    comic,
    comicId,
    loading,
    errorMessage,
    loadComic,
    createComic,
    updateComic,
    publishComic,
    deleteComic,
  };
});
