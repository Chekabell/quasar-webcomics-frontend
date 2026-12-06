import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type {
  AcceptedTagSuggestion,
  AiAutotagRunStatus,
  AiStatus,
  AutotagStart,
  TagSuggestion,
  TagSuggestionsResponse,
} from 'src/shared/types/ai';
import type { Comic } from 'src/shared/types/comic';
import {
  comicsService,
  type ComicWriteInput,
} from 'src/features/comics/api';

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: unknown; skipped?: boolean };

/** 404/409 от accept/reject: подсказка уже обработана или удалена. */
function isTerminalSuggestionError(error: unknown): boolean {
  const status = (error as ApiError).status;
  return status === 404 || status === 409;
}

export const useComicStore = defineStore('comic', () => {
  const comic = ref<Comic | null>(null);
  const comicId = ref<string>('');
  const loading = ref(false);
  const errorMessage = ref('');

  const aiEnabled = ref(false);
  const suggestions = ref<Array<TagSuggestion>>([]);
  const runStatus = ref<AiAutotagRunStatus | null>(null);
  const runError = ref('');
  const suggestionsLoading = ref(false);
  const suggestionsError = ref('');
  const autotagLoading = ref(false);

  // Контекст формы: ответы по старому комиксу не должны попасть в новый.
  let aiContext = 0;
  let aiComicId: number | null = null;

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

  /** Сбросить подсказки и статус прогона при смене комикса/unmount. */
  function resetAiSuggestions() {
    aiContext += 1;
    suggestions.value = [];
    runStatus.value = null;
    runError.value = '';
    suggestionsLoading.value = false;
    suggestionsError.value = '';
    autotagLoading.value = false;
  }

  /** Зафиксировать комикс, к которому относятся подсказки; при смене — сброс. */
  function setAiComic(id: number | null) {
    if (aiComicId === id) {
      return;
    }
    aiComicId = id;
    resetAiSuggestions();
  }

  async function loadAiStatus(): Promise<ActionResult<AiStatus>> {
    try {
      const status = await comicsService.getAiStatus();
      aiEnabled.value = status.enabled;
      return { success: true, data: status };
    } catch (error) {
      // Неизвестный статус трактуем как «AI недоступен»: блок просто не рендерим.
      aiEnabled.value = false;
      return { success: false, error };
    }
  }

  async function requestAutotag(
    id: number,
  ): Promise<ActionResult<AutotagStart>> {
    if (autotagLoading.value) {
      return { success: false, error: null };
    }
    const context = aiContext;
    autotagLoading.value = true;
    try {
      const run = await comicsService.requestAutotag(id);
      if (context === aiContext) {
        // Новый прогон заменяет pending-подсказки на бэкенде — старые неактуальны.
        suggestions.value = [];
        runStatus.value = run.status;
        runError.value = '';
        suggestionsError.value = '';
      }
      return { success: true, data: run };
    } catch (error) {
      if (context === aiContext && (error as ApiError).status === 409) {
        runStatus.value = 'running';
        runError.value = '';
        suggestionsError.value = '';
      }
      return { success: false, error };
    } finally {
      if (context === aiContext) {
        autotagLoading.value = false;
      }
    }
  }

  async function loadTagSuggestions(
    id: number,
  ): Promise<ActionResult<TagSuggestionsResponse>> {
    if (suggestionsLoading.value) {
      // Не накладываем запросы polling-а друг на друга.
      return { success: false, error: null, skipped: true };
    }
    const context = aiContext;
    suggestionsLoading.value = true;
    suggestionsError.value = '';
    try {
      const response = await comicsService.getTagSuggestions(id);
      if (context !== aiContext) {
        return { success: false, error: null, skipped: true };
      }
      suggestions.value = response.data.filter(
        (item) => item.status === 'pending',
      );
      runStatus.value = response.meta.run?.status ?? null;
      runError.value = response.meta.run?.error ?? '';
      return { success: true, data: response };
    } catch (error) {
      if (context === aiContext) {
        suggestionsError.value = 'Не удалось получить подсказки';
      }
      return { success: false, error };
    } finally {
      if (context === aiContext) {
        suggestionsLoading.value = false;
      }
    }
  }

  async function acceptTagSuggestion(
    id: number,
    suggestionId: number,
  ): Promise<ActionResult<AcceptedTagSuggestion>> {
    const context = aiContext;
    try {
      const accepted = await comicsService.acceptTagSuggestion(
        id,
        suggestionId,
      );
      if (context === aiContext) {
        suggestions.value = suggestions.value.filter(
          (item) => item.id !== suggestionId,
        );
        suggestionsError.value = '';
      }
      return { success: true, data: accepted };
    } catch (error) {
      if (context === aiContext && isTerminalSuggestionError(error)) {
        // Подсказку уже нельзя принять: убираем «залипший» чип из списка.
        suggestions.value = suggestions.value.filter(
          (item) => item.id !== suggestionId,
        );
      }
      return { success: false, error };
    }
  }

  async function rejectTagSuggestion(
    id: number,
    suggestionId: number,
  ): Promise<ActionResult<TagSuggestion>> {
    const context = aiContext;
    try {
      const rejected = await comicsService.rejectTagSuggestion(
        id,
        suggestionId,
      );
      if (context === aiContext) {
        suggestions.value = suggestions.value.filter(
          (item) => item.id !== suggestionId,
        );
        suggestionsError.value = '';
      }
      return { success: true, data: rejected };
    } catch (error) {
      if (context === aiContext && isTerminalSuggestionError(error)) {
        // Подсказку уже нельзя отклонить: убираем «залипший» чип из списка.
        suggestions.value = suggestions.value.filter(
          (item) => item.id !== suggestionId,
        );
      }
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
    aiEnabled,
    suggestions,
    runStatus,
    runError,
    suggestionsLoading,
    suggestionsError,
    autotagLoading,
    setAiComic,
    resetAiSuggestions,
    loadAiStatus,
    requestAutotag,
    loadTagSuggestions,
    acceptTagSuggestion,
    rejectTagSuggestion,
  };
});
