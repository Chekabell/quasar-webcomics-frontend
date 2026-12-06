<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useComicStore } from 'src/features/comics/store';
import ComicForm, { type ComicFormInitial } from 'src/features/comics/components/ComicForm.vue';
import type { ComicWriteInput } from 'src/features/comics/api';

const props = defineProps<{
  comicId: string;
}>();

const $q = useQuasar();
const router = useRouter();
const comicStore = useComicStore();

const initial = computed<ComicFormInitial>(() => {
  const comic = comicStore.comic;
  return {
    title: comic?.title,
    description: comic?.description,
    year: comic?.year,
    type: comic?.type,
    tagIds: comic?.tags.map((tag) => tag.id),
    coverUrl: comic?.cover_image,
  };
});

async function onSubmit(input: ComicWriteInput) {
  const result = await comicStore.updateComic(props.comicId, input);
  if (result.success) {
    $q.notify({ message: 'Комикс сохранён', color: 'green' });
    await router.push({
      name: 'comic',
      params: { comicId: props.comicId },
    });
    return;
  }
  $q.notify({ message: comicStore.errorMessage, color: 'negative' });
}

function cancel() {
  void router.push({
    name: 'comic',
    params: { comicId: props.comicId },
  });
}

onMounted(() => {
  void comicStore.loadComic(props.comicId);
});
</script>

<template>
  <div class="edit-page content-width q-pt-xl">
    <div class="edit-page__inner glass-panel q-pa-lg">
      <div class="page-heading q-mb-md">Редактирование комикса</div>

      <q-skeleton v-if="comicStore.loading" type="rect" height="400px" />

      <q-banner
        v-else-if="!comicStore.comic"
        class="bg-negative"
      >
        {{ comicStore.errorMessage || 'Комикс не найден' }}
      </q-banner>

      <ComicForm
        v-else
        :key="comicStore.comic.id"
        :initial="initial"
        :comic-id="comicStore.comic.id"
        submit-label="Сохранить изменения"
        :busy="comicStore.loading"
        :error-message="comicStore.errorMessage"
        @submit="onSubmit"
        @cancel="cancel"
      />
    </div>
  </div>
</template>

<style scoped>
.edit-page {
  display: flex;
  justify-content: center;
  width: 100%;
  min-height: 100%;
}

.edit-page__inner {
  width: 100%;
  border-radius: var(--radius-lg);
}

@media (max-width: 768px) {
  .edit-page__inner {
    width: 95%;
  }
}
</style>
