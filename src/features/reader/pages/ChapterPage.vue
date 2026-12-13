<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { chaptersService } from 'src/features/reader/api';
import {
  isPagesProcessing,
  PAGES_POLL_INTERVAL_MS,
  PAGES_POLL_MAX_ATTEMPTS,
} from 'src/features/reader/pagesStatus';
import { useAuthStore } from 'src/features/auth/store';
import { useProgressStore } from 'src/features/progress/store';
import type { ApiError, PageMeta } from 'src/shared/types/api';
import type { Chapter, Page } from 'src/shared/types/comic';

type ReaderMode = 'pages' | 'webtoon';

const props = defineProps<{
  comicId: string;
  chapterId: string;
}>();

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const progressStore = useProgressStore();

const MODE_KEY = 'webcomics-reader-mode';
const PAGE_CHUNK = 100;
const MAX_CHUNKS = 20;

const pages = ref<Array<Page>>([]);
const pageMeta = ref<PageMeta | null>(null);
const chapter = ref<Chapter | null>(null);
const currentIndex = ref(0);
const loading = ref(false);
const errorMessage = ref('');
const mode = ref<ReaderMode>('pages');
let pollTimer: ReturnType<typeof setTimeout> | undefined;
let progressTimer: ReturnType<typeof setTimeout> | undefined;
let observer: IntersectionObserver | undefined;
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

function storedMode(): ReaderMode {
  try {
    return localStorage.getItem(MODE_KEY) === 'webtoon'
      ? 'webtoon'
      : 'pages';
  } catch {
    return 'pages';
  }
}

function initialMode(): ReaderMode {
  return route.query.mode === 'webtoon' ? 'webtoon' : storedMode();
}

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
      PAGE_CHUNK,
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

async function loadAllPages() {
  loading.value = true;
  errorMessage.value = '';
  try {
    let page = 1;
    let all: Array<Page> = [];
    let meta: PageMeta | null = null;
    for (let chunk = 0; chunk < MAX_CHUNKS; chunk += 1) {
      const result = await chaptersService.getPages(
        props.comicId,
        props.chapterId,
        page,
        PAGE_CHUNK,
      );
      all = all.concat(result.data);
      meta = meta ?? result.meta;
      if (page >= result.meta.last_page) {
        break;
      }
      page += 1;
    }
    pages.value = all;
    pageMeta.value = meta
      ? { ...meta, current_page: meta.last_page, has_next: false }
      : null;
    currentIndex.value = 0;
    await nextTick();
    observePages();
    window.scrollTo(0, 0);
  } catch (error) {
    errorMessage.value = (error as ApiError).userMessage;
    pages.value = [];
  } finally {
    loading.value = false;
  }
}

async function loadContent() {
  if (mode.value === 'webtoon') {
    await loadAllPages();
  } else {
    await loadPages();
  }
}

function scrollToIndex(index: number) {
  const element = document.querySelector<HTMLElement>(
    `[data-page-index="${index}"]`,
  );
  element?.scrollIntoView({ block: 'start' });
}

async function setMode(next: ReaderMode) {
  if (next === mode.value) {
    return;
  }
  const targetNumber = currentPage.value?.page_number ?? 1;
  mode.value = next;
  try {
    localStorage.setItem(MODE_KEY, next);
  } catch {
    // storage может быть недоступен
  }
  void router.replace({
    query: next === 'webtoon' ? { mode: 'webtoon' } : {},
  });

  if (next === 'webtoon') {
    await loadAllPages();
    const index = pages.value.findIndex(
      (page) => page.page_number === targetNumber,
    );
    currentIndex.value = index >= 0 ? index : 0;
    await nextTick();
    scrollToIndex(currentIndex.value);
    observePages();
    queueProgressSave();
    return;
  }

  const page = Math.max(1, Math.ceil(targetNumber / PAGE_CHUNK));
  await loadPages(page);
  const index = pages.value.findIndex(
    (item) => item.page_number === targetNumber,
  );
  currentIndex.value = index >= 0 ? index : 0;
  window.scrollTo(0, 0);
  queueProgressSave();
}

function clearPollTimer() {
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = undefined;
  }
}

function schedulePoll() {
  clearPollTimer();
  pollAttempts = 0;
  pollTimer = setTimeout(() => {
    void pollStatus();
  }, PAGES_POLL_INTERVAL_MS);
}

async function pollStatus() {
  pollTimer = undefined;
  pollAttempts += 1;
  await loadChapter();
  const status = chapter.value?.pages_status;
  if (status === 'ready') {
    await loadContent();
    void saveProgress();
    return;
  }
  if (status === 'failed') {
    errorMessage.value =
      chapter.value?.pages_error || 'Не удалось обработать архив главы';
    return;
  }
  if (pollAttempts >= PAGES_POLL_MAX_ATTEMPTS) {
    errorMessage.value =
      'Превышено время ожидания обработки страниц. Обновите страницу позже — глава продолжит обрабатываться.';
    return;
  }
  pollTimer = setTimeout(() => {
    void pollStatus();
  }, PAGES_POLL_INTERVAL_MS);
}

function queueProgressSave() {
  if (progressTimer) {
    clearTimeout(progressTimer);
  }
  progressTimer = setTimeout(() => {
    void saveProgress();
  }, 450);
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

function observePages() {
  observer?.disconnect();
  if (mode.value !== 'webtoon') {
    return;
  }
  const nodes = document.querySelectorAll<HTMLElement>('.webtoon-page');
  if (!nodes.length) {
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) {
        return;
      }
      const index = Number(
        (visible.target as HTMLElement).dataset.pageIndex ?? -1,
      );
      if (index >= 0 && index !== currentIndex.value) {
        currentIndex.value = index;
        queueProgressSave();
      }
    },
    { rootMargin: '-5% 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75] },
  );
  nodes.forEach((node) => observer?.observe(node));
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
  goToPreviousChapter();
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
  goToNextChapter();
}

function onKeydown(event: KeyboardEvent) {
  if (mode.value !== 'pages') {
    return;
  }
  if (event.key === 'ArrowLeft') {
    void toPrev();
  } else if (event.key === 'ArrowRight') {
    void toNext();
  }
}

async function load() {
  clearPollTimer();
  pollAttempts = 0;
  loading.value = true;
  errorMessage.value = '';
  pages.value = [];
  chapter.value = null;
  const loaded = await loadChapter();
  if (isPagesProcessing(loaded?.pages_status)) {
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
  await loadContent();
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
    observer?.disconnect();
    void load();
  },
);

onMounted(() => {
  mode.value = initialMode();
  try {
    localStorage.setItem(MODE_KEY, mode.value);
  } catch {
    // storage может быть недоступен
  }
  void load();
  window.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
  observer?.disconnect();
  clearPollTimer();
  if (progressTimer) {
    clearTimeout(progressTimer);
  }
});
</script>

<template>
  <div class="column content-center full-width chapter-reader">
    <div class="reader-toolbar glass-panel">
      <div class="reader-mode" role="group" aria-label="Режим чтения">
        <button
          type="button"
          class="reader-mode__button"
          :class="{ 'is-active': mode === 'pages' }"
          :aria-pressed="mode === 'pages'"
          @click="setMode('pages')"
        >
          <q-icon name="auto_stories" size="16px" />
          Страницы
        </button>
        <button
          type="button"
          class="reader-mode__button"
          :class="{ 'is-active': mode === 'webtoon' }"
          :aria-pressed="mode === 'webtoon'"
          @click="setMode('webtoon')"
        >
          <q-icon name="view_stream" size="16px" />
          Лента
        </button>
      </div>
      <span class="reader-toolbar__counter">
        {{ currentPage?.page_number ?? 0 }} /
        {{ pageMeta?.total ?? pages.length }}
      </span>
    </div>

    <q-banner v-if="errorMessage" class="bg-negative text-white reader-error">
      {{ errorMessage }}
    </q-banner>

    <div
      v-else-if="chapter && isPagesProcessing(chapter.pages_status)"
      class="reader-status"
    >
      <q-spinner color="primary" size="32px" />
      <span>Страницы обрабатываются, подождите…</span>
    </div>

    <q-skeleton v-else-if="loading" class="reader-skeleton" type="rect" />

    <template v-else-if="pages.length">
      <div v-if="mode === 'pages' && currentPage" class="page">
        <img
          class="page-image"
          :src="currentPage.image_url"
          :alt="`Страница ${currentPage.page_number}`"
          decoding="async"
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
      </div>

      <div v-else class="webtoon">
        <div
          v-for="(item, index) in pages"
          :key="item.id"
          class="webtoon-page"
          :data-page-index="index"
        >
          <img
            :src="item.image_url"
            :alt="`Страница ${item.page_number}`"
            :style="
              item.width && item.height
                ? { aspectRatio: `${item.width} / ${item.height}` }
                : undefined
            "
            loading="lazy"
            decoding="async"
          />
          <span class="webtoon-page__number">{{ item.page_number }}</span>
        </div>
      </div>
    </template>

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
  padding: 12px 0 24px;
  color: var(--text);
}

.reader-toolbar {
  position: sticky;
  top: calc(var(--header-height) + 8px);
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(760px, 92%);
  margin: 0 auto 12px;
  padding: 8px 10px;
}

.reader-mode {
  display: flex;
  gap: 4px;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
}

.reader-mode__button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;
}

.reader-mode__button.is-active {
  background: var(--surface-strong);
  color: var(--accent);
  box-shadow: var(--shadow-soft);
}

.reader-toolbar__counter {
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 800;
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

.webtoon {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: min(900px, 92%);
  margin: 0 auto;
  gap: 0;
  background: #0b0d12;
}

.webtoon-page {
  position: relative;
  width: 100%;
  content-visibility: auto;
  contain-intrinsic-size: 1200px;
}

.webtoon-page img {
  display: block;
  width: 100%;
  height: auto;
}

.webtoon-page__number {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.72rem;
}

.reader-error,
.reader-status,
.chapter-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: min(760px, 92%);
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
  margin-top: 24px;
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

@media (max-width: 800px) {
  .page {
    width: 100%;
  }

  .reader-toolbar {
    top: calc(var(--header-height) + 4px);
    width: 94%;
  }

  .reader-mode__button {
    padding: 0 9px;
  }

  .webtoon {
    width: 100%;
  }

  .reader-skeleton {
    width: 100%;
  }
}

@media (max-width: 1100px) {
  .chapter-reader {
    padding-bottom: 96px;
  }
}
</style>
