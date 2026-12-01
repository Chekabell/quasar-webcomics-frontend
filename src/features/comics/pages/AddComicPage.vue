<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useComicStore } from 'src/features/comics/store';
import ComicForm from 'src/features/comics/components/ComicForm.vue';
import type { ComicWriteInput } from 'src/features/comics/api';

const $q = useQuasar();
const router = useRouter();
const comicStore = useComicStore();

async function onSubmit(input: ComicWriteInput) {
  const result = await comicStore.createComic(input);
  if (!result.success) {
    $q.notify({ message: comicStore.errorMessage, color: 'negative' });
    return;
  }
  $q.notify({ message: 'Комикс создан', color: 'green' });
  await router.push({
    name: 'comic',
    params: { comicId: comicStore.comicId },
  });
}
</script>

<template>
  <div class="add-page content-width q-pt-xl">
    <div class="add-page__inner glass-panel q-pa-lg">
      <div class="page-heading q-mb-md">Новый комикс</div>
      <ComicForm
        submit-label="Добавить новый комикс"
        :busy="comicStore.loading"
        :error-message="comicStore.errorMessage"
        @submit="onSubmit"
      />
    </div>
  </div>
</template>

<style scoped>
.add-page {
  display: flex;
  justify-content: center;
  width: 100%;
  min-height: 100%;
}

.add-page__inner {
  width: 100%;
  border-radius: var(--radius-lg);
}

@media (max-width: 768px) {
  .add-page__inner {
    width: 95%;
  }
}
</style>
