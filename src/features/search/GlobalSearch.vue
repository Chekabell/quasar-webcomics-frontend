<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { comicsService } from 'src/features/comics/api';
import type { Comic } from 'src/shared/types/comic';

const router = useRouter();
const route = useRoute();

const query = ref('');
const results = ref<Array<Comic>>([]);
const loading = ref(false);
const open = ref(false);
const mobileOpen = ref(false);
const activeIndex = ref(-1);
const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
let requestId = 0;

const showResults = computed(
  () => open.value && query.value.trim().length >= 2,
);

async function search(term: string) {
  const current = ++requestId;
  loading.value = true;
  try {
    const data = await comicsService.getComics({
      search: term,
      per_page: 6,
      sort: 'newest',
    });
    if (current === requestId) {
      results.value = data.data;
      activeIndex.value = -1;
      open.value = true;
    }
  } catch {
    if (current === requestId) {
      results.value = [];
    }
  } finally {
    if (current === requestId) {
      loading.value = false;
    }
  }
}

function onInput() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  const term = query.value.trim();
  if (term.length < 2) {
    results.value = [];
    open.value = false;
    return;
  }
  debounceTimer = setTimeout(() => {
    void search(term);
  }, 250);
}

function openMobile() {
  mobileOpen.value = true;
  void nextTick(() => input.value?.focus());
}

function close() {
  open.value = false;
  activeIndex.value = -1;
}

function goToComic(comic: Comic) {
  close();
  mobileOpen.value = false;
  void router.push({ name: 'comic', params: { comicId: comic.id } });
}

function submit() {
  const term = query.value.trim();
  if (!term) {
    return;
  }
  close();
  mobileOpen.value = false;
  void router.push({ name: 'catalog', query: { search: term } });
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close();
    mobileOpen.value = false;
    input.value?.blur();
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (!results.value.length) {
      return;
    }
    open.value = true;
    activeIndex.value =
      activeIndex.value >= results.value.length - 1
        ? 0
        : activeIndex.value + 1;
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (!results.value.length) {
      return;
    }
    open.value = true;
    activeIndex.value =
      activeIndex.value <= 0
        ? results.value.length - 1
        : activeIndex.value - 1;
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const selected = results.value[activeIndex.value];
    if (selected) {
      goToComic(selected);
      return;
    }
    submit();
  }
}

function onDocumentPointer(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    close();
  }
}

watch(
  () => route.fullPath,
  () => {
    close();
    mobileOpen.value = false;
  },
);

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointer);
});

onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocumentPointer);
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});
</script>

<template>
  <div
    ref="root"
    class="global-search"
    :class="{ 'global-search--mobile-open': mobileOpen }"
    role="search"
  >
    <q-btn
      class="global-search__toggle"
      flat
      round
      dense
      icon="search"
      aria-label="Открыть поиск"
      @click="openMobile"
    />

    <div class="global-search__field">
      <q-icon name="search" size="20px" aria-hidden="true" />
      <input
        ref="input"
        v-model="query"
        type="search"
        class="global-search__input"
        placeholder="Найти комикс…"
        aria-label="Поиск комиксов"
        role="combobox"
        aria-autocomplete="list"
        aria-controls="global-search-results"
        :aria-expanded="showResults"
        :aria-activedescendant="
          activeIndex >= 0 ? `global-search-option-${activeIndex}` : ''
        "
        autocomplete="off"
        @input="onInput"
        @focus="query.trim().length >= 2 && (open = true)"
        @keydown="onKeydown"
      />
      <span v-if="loading" class="global-search__spinner" aria-hidden="true">
        <q-spinner size="16px" />
      </span>
      <button
        v-if="mobileOpen"
        class="global-search__close"
        type="button"
        aria-label="Закрыть поиск"
        @click="mobileOpen = false"
      >
        <q-icon name="close" size="20px" />
      </button>
    </div>

    <div v-if="showResults" class="global-search__results glass-panel">
      <div v-if="!results.length && !loading" class="global-search__empty">
        Ничего не найдено. Попробуйте другое название.
      </div>
      <ul
        v-else
        id="global-search-results"
        class="global-search__list"
        role="listbox"
        aria-label="Результаты поиска"
      >
        <li
          v-for="(comic, index) in results"
          :id="`global-search-option-${index}`"
          :key="comic.id"
          role="option"
          :aria-selected="index === activeIndex"
        >
          <button
            type="button"
            class="global-search__result"
            :class="{ 'is-active': index === activeIndex }"
            @click="goToComic(comic)"
            @mouseenter="activeIndex = index"
          >
            <img
              :src="comic.cover_image"
              alt=""
              width="40"
              height="56"
              loading="lazy"
            />
            <span class="global-search__result-text">
              <strong>{{ comic.title }}</strong>
              <span>{{ comic.type }} · {{ comic.year }} · ★ {{ comic.rating }}</span>
            </span>
          </button>
        </li>
      </ul>
      <button
        v-if="results.length"
        type="button"
        class="global-search__all"
        @click="submit"
      >
        Все результаты по запросу «{{ query.trim() }}»
      </button>
    </div>
  </div>
</template>

<style scoped>
.global-search {
  position: relative;
  flex: 1;
  max-width: 440px;
}

.global-search__toggle {
  display: none;
  color: var(--text-strong);
}

.global-search__field {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--surface-strong) 62%, transparent);
  color: var(--text-muted);
  backdrop-filter: blur(14px);
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.global-search__field:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.global-search__input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
}

.global-search__input::placeholder {
  color: var(--text-muted);
}

.global-search__input::-webkit-search-cancel-button {
  filter: grayscale(1);
}

.global-search__spinner {
  display: inline-flex;
  color: var(--accent);
}

.global-search__close {
  display: none;
  border: 0;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.global-search__results {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  left: 0;
  z-index: 50;
  padding: 8px;
  border-radius: var(--radius-md);
}

.global-search__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.global-search__result {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.global-search__result.is-active,
.global-search__result:hover {
  background: var(--accent-soft);
}

.global-search__result img {
  width: 40px;
  height: 56px;
  object-fit: cover;
  border-radius: 5px;
}

.global-search__result-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.global-search__result-text strong {
  overflow: hidden;
  color: var(--text-strong);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.global-search__result-text span {
  color: var(--text-muted);
  font-size: 0.78rem;
}

.global-search__empty {
  padding: 14px;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.global-search__all {
  width: 100%;
  margin-top: 4px;
  padding: 9px;
  border: 0;
  border-top: 1px solid var(--border);
  background: transparent;
  color: var(--accent);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}

@media (max-width: 900px) {
  .global-search {
    max-width: none;
  }

  .global-search__toggle {
    display: inline-flex;
  }

  .global-search__field {
    display: none;
  }

  .global-search__field {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: var(--surface-strong);
  }

  .global-search--mobile-open .global-search__field {
    position: fixed;
    top: 12px;
    right: 12px;
    left: 12px;
    z-index: 120;
    display: flex;
    background: var(--surface-solid);
  }

  .global-search--mobile-open .global-search__close {
    display: inline-flex;
  }

  .global-search--mobile-open .global-search__results {
    position: fixed;
    top: 66px;
    right: 12px;
    left: 12px;
    z-index: 119;
    background: var(--surface-solid);
  }
}
</style>
