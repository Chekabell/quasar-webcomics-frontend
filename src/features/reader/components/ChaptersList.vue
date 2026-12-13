<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';
import { useChaptersStore } from 'src/features/reader/store';
import { useComicStore } from 'src/features/comics/store';
import type { Chapter } from 'src/shared/types/comic';
import type { ChapterWriteInput } from 'src/features/reader/api';
import {
  isPagesProcessing,
  pagesStatusColor,
  pagesStatusLabel,
  PAGES_POLL_INTERVAL_MS,
  PAGES_POLL_MAX_ATTEMPTS,
} from 'src/features/reader/pagesStatus';
import ChapterFormDialog from 'src/features/reader/components/ChapterFormDialog.vue';

const router = useRouter();
const $q = useQuasar();
const chaptersStore = useChaptersStore();
const comicStore = useComicStore();
const authStore = useAuthStore();

const dialogOpen = ref(false);
const editingChapter = ref<Chapter | null>(null);
const busy = ref(false);
const formError = ref('');
const polling = new Set<number>();
let destroyed = false;

const canManage = computed(() => {
  const user = authStore.user;
  const comic = comicStore.comic;
  if (!user || !comic) {
    return false;
  }
  return (
    user.role === 'admin' ||
    (user.role === 'writer' && comic.author?.id === user.id)
  );
});

const suggestedNumber = computed(() => {
  const max = chaptersStore.chapters.reduce(
    (value, chapter) => Math.max(value, chapter.chapter_number),
    0,
  );
  return max + 1;
});

function openCreate() {
  editingChapter.value = null;
  formError.value = '';
  dialogOpen.value = true;
}

function openEdit(chapter: Chapter) {
  editingChapter.value = chapter;
  formError.value = '';
  dialogOpen.value = true;
}

async function onSubmit(input: ChapterWriteInput) {
  if (!comicStore.comicId) {
    return;
  }
  busy.value = true;
  formError.value = '';
  const result = editingChapter.value
    ? await chaptersStore.updateChapter(
        comicStore.comicId,
        editingChapter.value.id,
        input,
      )
    : await chaptersStore.createChapter(comicStore.comicId, input);
  busy.value = false;

  if (!result.success) {
    formError.value = chaptersStore.errorMessage;
    return;
  }

  dialogOpen.value = false;
  const chapter = result.data;
  if (chapter && isPagesProcessing(chapter.pages_status)) {
    $q.notify({
      message: 'Глава сохранена, страницы обрабатываются…',
      color: 'info',
    });
    void pollChapter(chapter.id);
    return;
  }
  $q.notify({ message: 'Глава сохранена', color: 'green' });
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function pollChapter(chapterId: number) {
  if (polling.has(chapterId)) {
    return;
  }
  polling.add(chapterId);

  try {
    for (let attempt = 0; attempt < PAGES_POLL_MAX_ATTEMPTS; attempt += 1) {
      await wait(PAGES_POLL_INTERVAL_MS);
      if (destroyed) {
        return;
      }
      const chapter = await chaptersStore.refreshChapter(
        comicStore.comicId,
        chapterId,
      );
      if (!chapter) {
        $q.notify({
          message: 'Не удалось проверить статус обработки главы',
          color: 'negative',
        });
        return;
      }
      if (chapter.pages_status === 'ready') {
        $q.notify({ message: 'Страницы главы готовы', color: 'green' });
        return;
      }
      if (chapter.pages_status === 'failed') {
        $q.notify({
          message: chapter.pages_error || 'Не удалось обработать архив',
          color: 'negative',
          timeout: 8000,
        });
        return;
      }
    }

    if (!destroyed) {
      $q.notify({
        message:
          'Обработка архива занимает больше времени — проверьте статус позже',
        color: 'warning',
        timeout: 6000,
      });
    }
  } finally {
    polling.delete(chapterId);
  }
}

function deleteChapter(chapter: Chapter) {
  $q.dialog({
    title: 'Удалить главу?',
    message: `Глава ${chapter.full_chapter_number} «${chapter.title}» и её страницы будут удалены.`,
    ok: { label: 'Удалить', color: 'negative' },
    cancel: { label: 'Отмена', flat: true },
    persistent: true,
  }).onOk(() => {
    void (async () => {
    const result = await chaptersStore.deleteChapter(
      comicStore.comicId,
      chapter.id,
    );
    if (result.success) {
      $q.notify({ message: 'Глава удалена', color: 'green' });
    } else {
      $q.notify({
        message: chaptersStore.errorMessage,
        color: 'negative',
      });
    }
    })();
  });
}

function toChapter(chapter: Chapter) {
  if (chapter.pages_status !== 'ready') {
    return;
  }
  void router.push({
    name: 'chapter',
    params: {
      comicId: chapter.comic_id,
      chapterId: chapter.id,
    },
  });
}

function startExistingPolls() {
  chaptersStore.chapters
    .filter((chapter) => isPagesProcessing(chapter.pages_status))
    .forEach((chapter) => void pollChapter(chapter.id));
}

watch(
  () => chaptersStore.chapters,
  () => {
    startExistingPolls();
  },
);

void startExistingPolls();

onUnmounted(() => {
  destroyed = true;
  polling.clear();
});
</script>

<template>
  <q-list class="chapter-list">
    <q-banner
      v-if="chaptersStore.errorMessage"
      class="bg-negative text-white full-width"
    >
      {{ chaptersStore.errorMessage }}
    </q-banner>

    <q-item
      v-if="canManage"
      class="full-width justify-center q-mx-2 q-py-xs q-px-none"
    >
      <div class="chapter-item chapter-item--action cursor-pointer" @click="openCreate">
        <div class="q-px-lg">Добавить новую главу +</div>
      </div>
    </q-item>

    <q-skeleton v-if="chaptersStore.loading" type="rect" height="48px" />

    <template v-else>
      <q-item
        v-for="chapter in chaptersStore.chapters"
        :key="chapter.id"
        class="full-width q-py-xs q-px-none"
      >
        <div class="chapter-item" :class="{ 'chapter-item--disabled': chapter.pages_status !== 'ready' }">
          <div class="number q-px-lg" @click="toChapter(chapter)">
            {{ chapter.full_chapter_number }}
          </div>
          <q-separator dark vertical />
          <div class="title q-px-lg" @click="toChapter(chapter)">
            {{ chapter.title }}
          </div>
          <q-chip
            v-if="chapter.pages_status !== 'ready'"
            :color="pagesStatusColor(chapter.pages_status)"
            text-color="white"
            dense
            class="q-mr-sm"
          >
            {{ pagesStatusLabel(chapter.pages_status) }}
          </q-chip>
          <div v-if="canManage" class="row q-gutter-xs q-pr-sm">
            <q-btn
              flat
              dense
              round
              icon="edit"
              color="primary"
              @click.stop="openEdit(chapter)"
            />
            <q-btn
              flat
              dense
              round
              icon="delete"
              color="primary"
              @click.stop="deleteChapter(chapter)"
            />
          </div>
        </div>
      </q-item>

      <q-item v-if="!chaptersStore.chapters.length" class="justify-center">
        <div class="muted q-pa-md">Глав пока нет</div>
      </q-item>
    </template>

    <q-item
      v-if="chaptersStore.pagesCount > 1"
      class="paginator-wrapper q-py-xs"
    >
      <div class="paginator q-px-sm">
        <q-pagination
          v-model="chaptersStore.currentPage"
          :max="chaptersStore.pagesCount"
          input
          color="primary"
          @update:model-value="chaptersStore.getPage"
        />
      </div>
    </q-item>

    <ChapterFormDialog
      v-model="dialogOpen"
      :chapter="editingChapter"
      :suggested-number="suggestedNumber"
      :busy="busy"
      :error-message="formError"
      @submit="onSubmit"
    />
  </q-list>
</template>

<style lang="scss" scoped>
.chapter-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;

  .paginator-wrapper {
    display: flex;
    justify-content: center;
    width: 30%;

    .paginator {
      border: 1px solid var(--border);
      border-radius: 30px;
    }
  }

  .chapter-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: 100%;
    border: 1px solid var(--border);
    border-radius: 30px;
    background: color-mix(in srgb, var(--surface-strong) 45%, transparent);
    transition:
      border-color var(--transition-base),
      background var(--transition-base);

    &--action {
      justify-content: center;
      border-style: dashed;
      color: var(--accent);
      font-weight: 800;
    }

    &--disabled {
      opacity: 0.75;
    }

    &:hover {
      z-index: 4;
      border-color: var(--accent);
      background: var(--accent-soft);
    }

    &:active {
      background: var(--accent-soft);
    }

    .number {
      display: flex;
      justify-content: center;
      width: 8%;
      cursor: pointer;
    }

    .title {
      display: flex;
      flex: 1;
      justify-content: flex-start;
      cursor: pointer;
    }
  }
}
</style>
