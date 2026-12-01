<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { chaptersService } from 'src/features/reader/api';
import { useAuthStore } from 'src/features/auth/store';
import { useProgressStore } from 'src/features/progress/store';
import type { ApiError, PageMeta } from 'src/shared/types/api';
import type { Chapter, Page } from 'src/shared/types/comic';

const props = defineProps<{
  comicId: string;
  chapterId: string;
}>();

const router = useRouter();
const authStore = useAuthStore();
const progressStore = useProgressStore();

const pages = ref<Array<Page>>([]);
const pageMeta = ref<PageMeta | null>(null);
const chapter = ref<Chapter | null>(null);
const currentIndex = ref(0);
const loading = ref(false);
const errorMessage = ref('');
let pollTimer: ReturnType<typeof setTimeout> | undefined;
let pollAttempts = 0;

const currentPage = computed(() => pages.value[currentIndex.value] ?? null);
const hasPrev = computed(
  () =>
    currentIndex.value > 0 ||
    Boolean(pageMeta.value?.has_prev) ||
    Boolean(chapter.value?.previous_chapter),
);
const hasNext = computed(
  () =>
    currentIndex.value < pages.value.length - 1 ||
    Boolean(pageMeta.value?.has_next) ||
    Boolean(chapter.value?.next_chapter),
);
const isLastPage = computed(
  () =>
    currentIndex.value === pages.value.length - 1 &&
    !pageMeta.value?.has_next,
);

async function loadChapter(): Promise<Chapter | null> {
  try {
    const loaded = await chaptersService.getChapter(
      props.comicId,
      props.chapterId,
    );
    chapter.value = loaded;
    return loaded;
  } catch (error) {
    errorMessage.value = (error as ApiError).userMessage;
    return null;
  }
}

async function loadPages(page = 1) {
  loading.value = true;
  errorMessage.value = '';
  try {
    const result = await chaptersService.getPages(
      props.comicId,
      props.chapterId,
      page,
      100,
    );
    pages.value = result.data;
    pageMeta.value = result.meta;
    currentIndex.value = 0;
    window.scrollTo(0, 0);
  } catch (error) {
    errorMessage.value = (error as ApiError).userMessage;
    pages.value = [];
  } finally {
    loading.value = false;
  }
}

function schedulePoll() {
  if (pollTimer) {
    clearTimeout(pollTimer);
  }
  pollAttempts = 0;
  pollTimer = setTimeout(() => {
    void pollStatus();
  }, 2000);
}

async function pollStatus() {
  pollAttempts += 1;
  await loadChapter();
  const status = chapter.value?.pages_status;
  if (status === 'ready') {
    await loadPages();
    void saveProgress();
    return;
  }
  if (status === 'failed') {
    errorMessage.value =
      chapter.value?.pages_error || 'Не удалось обработать архив главы';
    return;
  }
  if (pollAttempts >= 60) {
    errorMessage.value = 'Превышено время ожидания обработки страниц';
    return;
  }
  pollTimer = setTimeout(() => {
    void pollStatus();
  }, 2000);
}

async function saveProgress() {
  if (!authStore.isAuthenticated || !currentPage.value) {
    return;
  }
  const total = pageMeta.value?.total || pages.value.length;
  const pageNumber = currentPage.value.page_number;
  await progressStore.saveProgress(props.comicId, props.chapterId, {
    current_page: pageNumber,
    read_percentage: total ? Math.min(pageNumber / total, 1) : 0,
    is_completed: isLastPage.value,
  });
}

async function toPrev() {
  if (currentIndex.value > 0) {
    currentIndex.value -= 1;
    window.scrollTo(0, 0);
    void saveProgress();
    return;
  }
  if (pageMeta.value?.has_prev) {
    await loadPages(pageMeta.value.current_page - 1);
    void saveProgress();
    return;
  }
  const previous = chapter.value?.previous_chapter;
  if (previous) {
    await router.push({
      name: 'chapter',
      params: { comicId: props.comicId, chapterId: previous.id },
    });
  }
}

function goToPreviousChapter() {
  const previous = chapter.value?.previous_chapter;
  if (previous) {
    void router.push({
      name: 'chapter',
      params: { comicId: props.comicId, chapterId: previous.id },
    });
  }
}

function goToNextChapter() {
  const next = chapter.value?.next_chapter;
  if (next) {
    void router.push({
      name: 'chapter',
      params: { comicId: props.comicId, chapterId: next.id },
    });
  }
}

async function toNext() {
  if (currentIndex.value < pages.value.length - 1) {
    currentIndex.value += 1;
    window.scrollTo(0, 0);
    void saveProgress();
    return;
  }
  if (pageMeta.value?.has_next) {
    await loadPages(pageMeta.value.current_page + 1);
    void saveProgress();
    return;
  }
  const next = chapter.value?.next_chapter;
  if (next) {
    await router.push({
      name: 'chapter',
      params: { comicId: props.comicId, chapterId: next.id },
    });
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft') {
    void toPrev();
  } else if (event.key === 'ArrowRight') {
    void toNext();
  }
}

async function load() {
  loading.value = true;
  pages.value = [];
  chapter.value = null;
  const loaded = await loadChapter();
  if (
    loaded?.pages_status === 'pending' ||
    loaded?.pages_status === 'processing'
  ) {
    loading.value = false;
    schedulePoll();
    return;
  }
  if (loaded?.pages_status === 'failed') {
    loading.value = false;
    errorMessage.value =
      loaded.pages_error || 'Не удалось обработать архив главы';
    return;
  }
  await loadPages();
  void saveProgress();
}

watch(
  () => authStore.isAuthenticated,
  (authenticated) => {
    if (authenticated) {
      void saveProgress();
    }
  },
);

watch(
  () => [props.comicId, props.chapterId],
  () => {
    void load();
  },
);

onMounted(() => {
  void load();
  window.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
  if (pollTimer) {
    clearTimeout(pollTimer);
  }
});
</script>

<template>
  <div class="column content-center full-width chapter-reader">
    <q-banner v-if="errorMessage" class="bg-negative text-white reader-error">
      {{ errorMessage }}
    </q-banner>

    <div
      v-else-if="
        chapter &&
        (chapter.pages_status === 'pending' ||
          chapter.pages_status === 'processing')
      "
      class="reader-status"
    >
      <q-spinner color="primary" size="32px" />
      <span>Страницы обрабатываются, подождите…</span>
    </div>

    <q-skeleton v-else-if="loading" class="reader-skeleton" type="rect" />

    <div v-else-if="currentPage" class="page">
      <img
        class="page-image"
        :src="currentPage.image_url"
        :alt="`Страница ${currentPage.page_number}`"
      />
      <div class="reader-overlay">
        <div
          v-if="hasPrev"
          class="prev"
          title="Предыдущая страница"
          @click="toPrev"
        />
        <div
          v-if="hasNext"
          class="next"
          title="Следующая страница"
          @click="toNext"
        />
      </div>
      <div class="counter">
        {{ currentPage.page_number }} / {{ pageMeta?.total ?? pages.length }}
      </div>
    </div>

    <div v-else class="reader-empty">В главе нет страниц</div>

    <div v-if="chapter" class="chapter-nav">
      <q-btn
        flat
        color="primary"
        icon="chevron_left"
        label="Предыдущая глава"
        :disable="!chapter.previous_chapter"
        @click="goToPreviousChapter"
      />
      <span class="chapter-nav__title">{{ chapter.title }}</span>
      <q-btn
        flat
        color="primary"
        icon-right="chevron_right"
        label="Следующая глава"
        :disable="!chapter.next_chapter"
        @click="goToNextChapter"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.chapter-reader {
  min-height: 100%;
  padding: 20px 0;
  color: var(--text);
}

.page {
  position: relative;
  width: 60%;
  max-width: 1000px;
}

.page-image {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
}

.reader-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}

.prev,
.next {
  width: 20%;
  height: 100%;
  cursor: pointer;
  pointer-events: auto;
}

.counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 2px 10px;
  color: white;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 12px;
  font-size: 13px;
}

.reader-error,
.reader-status,
.chapter-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 60%;
  margin: 0 auto;
}

.reader-error {
  display: block;
}

.reader-status {
  padding: 40px;
  color: var(--text-muted);
}

.chapter-nav {
  margin-top: 20px;
  color: var(--text);
}

.chapter-nav__title {
  color: var(--text-strong);
  font-weight: 700;
}

.reader-skeleton {
  width: 60%;
  height: 70vh;
}

.reader-empty {
  padding: 40px;
  color: var(--text-muted);
}
</style>
