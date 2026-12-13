import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Tag } from 'src/shared/types/comic';
import {
  tagsService,
  type TagWriteInput,
} from 'src/features/catalog/api';

function sortByTitle(tags: Array<Tag>): Array<Tag> {
  return [...tags].sort((left, right) =>
    left.title.localeCompare(right.title, 'ru'),
  );
}

export const useTagsListStore = defineStore('tagsList', () => {
  const tags = ref<Array<Tag>>([]);
  const loading = ref(false);
  const errorMessage = ref('');
  let loaded = false;

  async function loadTags(force = false) {
    if (loaded && !force) {
      return { success: true, data: tags.value };
    }
    loading.value = true;
    errorMessage.value = '';
    try {
      tags.value = await tagsService.getTags();
      loaded = true;
      return { success: true, data: tags.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  /** Создание тега (admin). После успеха список фильтров обновляется сразу. */
  async function createTag(input: TagWriteInput) {
    errorMessage.value = '';
    try {
      const tag = await tagsService.createTag(input);
      tags.value = sortByTitle([...tags.value, tag]);
      return { success: true, data: tag };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  /** Редактирование тега (admin). 409 — дубликат названия. */
  async function updateTag(id: number, input: TagWriteInput) {
    errorMessage.value = '';
    try {
      const tag = await tagsService.updateTag(id, input);
      tags.value = sortByTitle(
        tags.value.map((item) => (item.id === tag.id ? tag : item)),
      );
      return { success: true, data: tag };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  /** Удаление тега (admin). 409 — тег используется в комиксах. */
  async function deleteTag(id: number) {
    errorMessage.value = '';
    try {
      await tagsService.deleteTag(id);
      tags.value = tags.value.filter((item) => item.id !== id);
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  return {
    tags,
    loading,
    errorMessage,
    loadTags,
    createTag,
    updateTag,
    deleteTag,
  };
});
