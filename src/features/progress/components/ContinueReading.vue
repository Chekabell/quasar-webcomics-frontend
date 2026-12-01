<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';
import { useProgressStore } from 'src/features/progress/store';
import type { ReadingProgressItem } from 'src/shared/types/progress';

const authStore = useAuthStore();
const progressStore = useProgressStore();
const router = useRouter();

async function load() {
  if (!authStore.isAuthenticated) {
    progressStore.reset();
    return;
  }
  await progressStore.loadList(1);
}

function open(item: ReadingProgressItem) {
  void router.push({
    name: 'chapter',
    params: {
      comicId: item.comic.id,
      chapterId: item.chapter.id,
    },
  });
}

watch(
  () => authStore.isAuthenticated,
  () => {
    void load();
  },
);

onMounted(() => {
  void load();
});
</script>

<template>
  <section
    v-if="authStore.isAuthenticated"
    class="continue"
    aria-labelledby="continue-reading-title"
  >
    <h2 id="continue-reading-title" class="section-title continue__title">
      Продолжить чтение
    </h2>

    <q-skeleton v-if="progressStore.loading" type="rect" height="80px" />

    <div v-else-if="progressStore.items.length" class="continue__list">
      <q-card
        v-for="item in progressStore.items"
        :key="item.id"
        flat
        class="continue__card"
        @click="open(item)"
      >
        <div class="row no-wrap items-center q-gutter-md">
          <q-img
            :src="item.comic.cover_image"
            :ratio="3 / 4"
            class="continue__cover"
          />
          <div class="col">
            <div class="text-subtitle1">{{ item.comic.title }}</div>
            <div class="text-caption text-grey">
              {{ item.chapter.title }} · стр. {{ item.current_page }}
            </div>
            <q-linear-progress
              :value="item.read_percentage"
              color="accent"
              track-color="grey-9"
              class="q-mt-sm"
            />
          </div>
        </div>
      </q-card>
    </div>

    <div v-else class="text-grey continue__empty">
      Вы ещё не начали читать ни одного комикса.
    </div>
  </section>
</template>

<style scoped>
.continue {
  width: 100%;
  margin-bottom: 16px;
}

.continue__title {
  margin-bottom: 10px;
  font-size: clamp(1.4rem, 2.4vw, 2rem);
}

.continue__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.continue__card {
  padding: 10px;
  color: var(--text);
  cursor: pointer;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  backdrop-filter: blur(14px);
}

.continue__card:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.continue__cover {
  width: 60px;
  border-radius: 6px;
}

.continue__empty {
  padding: 8px 0;
  color: var(--text-muted);
}
</style>
