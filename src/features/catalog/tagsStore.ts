import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Tag } from 'src/shared/types/comic';
import { tagsService } from 'src/features/catalog/api';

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

  return { tags, loading, errorMessage, loadTags };
});
