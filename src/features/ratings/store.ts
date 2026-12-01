import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { RatingSummary } from 'src/shared/types/rating';
import { ratingsService } from 'src/features/ratings/api';

export const useRatingsStore = defineStore('ratings', () => {
  const summary = ref<RatingSummary | null>(null);
  const loading = ref(false);
  const saving = ref(false);
  const errorMessage = ref('');

  async function load(comicId: number | string) {
    loading.value = true;
    errorMessage.value = '';
    try {
      summary.value = await ratingsService.get(comicId);
      return { success: true, data: summary.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function setRate(comicId: number | string, rate: number) {
    saving.value = true;
    errorMessage.value = '';
    try {
      summary.value = await ratingsService.set(comicId, rate);
      return { success: true, data: summary.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    } finally {
      saving.value = false;
    }
  }

  async function clearRate(comicId: number | string) {
    saving.value = true;
    errorMessage.value = '';
    try {
      summary.value = await ratingsService.remove(comicId);
      return { success: true, data: summary.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    } finally {
      saving.value = false;
    }
  }

  function reset() {
    summary.value = null;
    errorMessage.value = '';
  }

  return {
    summary,
    loading,
    saving,
    errorMessage,
    load,
    setRate,
    clearRate,
    reset,
  };
});
