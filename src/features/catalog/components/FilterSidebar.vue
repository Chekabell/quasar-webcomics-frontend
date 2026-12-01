<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useTagsListStore } from 'src/features/catalog/tagsStore';
import { useComicsStore } from 'src/features/catalog/store';
import { useAuthStore } from 'src/features/auth/store';
import type { CatalogFilters } from 'src/features/catalog/store';

const emit = defineEmits<{ change: [] }>();

const comicsStore = useComicsStore();
const tagsStore = useTagsListStore();
const authStore = useAuthStore();

const search = ref(comicsStore.filters.search);
let debounceTimer: ReturnType<typeof setTimeout> | undefined;

const types = [
  { label: 'Все типы', value: '' },
  { label: 'Манга', value: 'манга' },
  { label: 'Манхва', value: 'манхва' },
  { label: 'Маньхуа', value: 'маньхуа' },
  { label: 'Западное', value: 'западное' },
  { label: 'Другое', value: 'другое' },
];

const sorts = [
  { label: 'Сначала новые', value: 'newest' },
  { label: 'По популярности', value: 'popular' },
  { label: 'Просмотры ↓', value: 'views_desc' },
  { label: 'Просмотры ↑', value: 'views_asc' },
  { label: 'Оценки ↓', value: 'ratings_desc' },
  { label: 'Оценки ↑', value: 'ratings_asc' },
];

const canSeeDrafts = computed(
  () =>
    authStore.user?.role === 'writer' || authStore.user?.role === 'admin',
);

const selectedTags = computed(() =>
  tagsStore.tags.filter((tag) => comicsStore.filters.tagIds.includes(tag.id)),
);

function apply(patch: Partial<CatalogFilters>) {
  comicsStore.setFilters(patch);
  emit('change');
}

function reset() {
  comicsStore.resetFilters();
  search.value = '';
  emit('change');
}

function removeTag(tagId: number) {
  apply({ tagIds: comicsStore.filters.tagIds.filter((id) => id !== tagId) });
}

watch(search, (value) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => apply({ search: value }), 350);
});

watch(
  () => comicsStore.filters.search,
  (value) => {
    if (value !== search.value) {
      search.value = value;
    }
  },
);

onMounted(() => {
  void tagsStore.loadTags();
});
</script>

<template>
  <aside class="filters glass-panel" aria-label="Фильтры каталога">
    <div class="filters__head">
      <div class="eyebrow">Фильтры</div>
      <q-btn
        flat
        dense
        no-caps
        color="primary"
        label="Сбросить"
        @click="reset"
      />
    </div>

    <div class="filters__group">
      <label class="filters__label" for="catalog-search">Поиск</label>
      <q-input
        id="catalog-search"
        v-model="search"
        dense
        outlined
        clearable
        debounce="0"
        placeholder="Название комикса"
        color="primary"
      >
        <template #prepend>
          <q-icon name="search" />
        </template>
      </q-input>
    </div>

    <div class="filters__group">
      <label class="filters__label" for="catalog-sort">Сортировка</label>
      <q-select
        id="catalog-sort"
        :model-value="comicsStore.filters.sort"
        dense
        outlined
        emit-value
        map-options
        :options="sorts"
        color="primary"
        @update:model-value="apply({ sort: $event })"
      />
    </div>

    <div class="filters__group">
      <label class="filters__label" for="catalog-type">Тип</label>
      <q-select
        id="catalog-type"
        :model-value="comicsStore.filters.type"
        dense
        outlined
        emit-value
        map-options
        :options="types"
        color="primary"
        @update:model-value="apply({ type: $event })"
      />
    </div>

    <div class="filters__group">
      <span class="filters__label">Годы</span>
      <div class="filters__years">
        <q-input
          :model-value="comicsStore.filters.yearMin"
          dense
          outlined
          type="number"
          placeholder="от"
          aria-label="Год от"
          color="primary"
          @update:model-value="apply({ yearMin: String($event ?? '') })"
        />
        <q-input
          :model-value="comicsStore.filters.yearMax"
          dense
          outlined
          type="number"
          placeholder="до"
          aria-label="Год до"
          color="primary"
          @update:model-value="apply({ yearMax: String($event ?? '') })"
        />
      </div>
    </div>

    <div class="filters__group">
      <label class="filters__label" for="catalog-tags">Теги</label>
      <q-select
        id="catalog-tags"
        :model-value="comicsStore.filters.tagIds"
        dense
        outlined
        multiple
        use-chips
        emit-value
        map-options
        :options="tagsStore.tags"
        option-value="id"
        option-label="title"
        label="Все теги"
        color="primary"
        @update:model-value="apply({ tagIds: $event })"
      />
      <div v-if="selectedTags.length" class="filters__selected">
        <button
          v-for="tag in selectedTags"
          :key="tag.id"
          type="button"
          class="chip filters__chip"
          @click="removeTag(tag.id)"
        >
          {{ tag.title }}
          <q-icon name="close" size="14px" />
        </button>
      </div>
    </div>

    <q-toggle
      v-if="canSeeDrafts"
      :model-value="comicsStore.filters.showDrafted"
      label="Только мои черновики"
      color="primary"
      class="filters__toggle"
      @update:model-value="apply({ showDrafted: $event })"
    />
  </aside>
</template>

<style scoped>
.filters {
  position: sticky;
  top: calc(var(--header-height) + 16px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 260px;
  flex-shrink: 0;
  padding: 18px;
  border-radius: var(--radius-md);
}

.filters__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.filters__group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filters__label {
  color: var(--text-muted);
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.filters__years {
  display: flex;
  gap: 8px;
}

.filters__selected {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.filters__chip {
  border: 0;
  background: var(--accent-soft);
  color: var(--text);
  cursor: pointer;
}

.filters__toggle {
  color: var(--text);
}

@media (max-width: 1000px) {
  .filters {
    position: static;
    width: 100%;
    border: 0;
    box-shadow: none;
    background: transparent;
    padding: 0;
    backdrop-filter: none;
  }
}
</style>
