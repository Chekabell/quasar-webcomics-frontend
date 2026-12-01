<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { LocationQuery, LocationQueryValue } from 'vue-router';
import { useComicsStore } from 'src/features/catalog/store';
import { useTagsListStore } from 'src/features/catalog/tagsStore';
import FilterSidebar from 'src/features/catalog/components/FilterSidebar.vue';
import ComicCard from 'src/shared/components/ComicCard.vue';

const route = useRoute();
const router = useRouter();
const comicsStore = useComicsStore();
const tagsStore = useTagsListStore();
const filtersOpen = ref(false);

const typeLabels: Record<string, string> = {
  манга: 'Манга',
  манхва: 'Манхва',
  маньхуа: 'Маньхуа',
  западное: 'Западное',
  другое: 'Другое',
};

function queryString(
  value: LocationQueryValue | Array<LocationQueryValue> | undefined,
): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function queryTags(
  value: LocationQueryValue | Array<LocationQueryValue> | undefined,
): Array<number> {
  return queryString(value)
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isInteger(item) && item > 0);
}

function buildQuery(page = comicsStore.currentPage): LocationQuery {
  const filters = comicsStore.filters;
  const query: LocationQuery = {};
  if (filters.search) query.search = filters.search;
  if (filters.type) query.type = filters.type;
  if (filters.yearMin) query.year_min = filters.yearMin;
  if (filters.yearMax) query.year_max = filters.yearMax;
  if (filters.tagIds.length) query.tags = filters.tagIds.join(',');
  if (filters.sort && filters.sort !== 'newest') query.sort = filters.sort;
  if (filters.showDrafted) query.status = 'draft';
  if (page > 1) query.page = String(page);
  return query;
}

function normalize(query: LocationQuery): string {
  const params = new URLSearchParams();
  Object.keys(query)
    .sort()
    .forEach((key) => {
      const value = query[key];
      if (value == null) {
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item) => item != null && params.append(key, item));
      } else {
        params.set(key, value);
      }
    });
  return params.toString();
}

function readQuery(query: LocationQuery = route.query) {
  comicsStore.setFilters({
    search: queryString(query.search),
    type: queryString(query.type),
    yearMin: queryString(query.year_min),
    yearMax: queryString(query.year_max),
    tagIds: queryTags(query.tags),
    sort: queryString(query.sort) || 'newest',
    showDrafted: queryString(query.status) === 'draft',
  });
}

async function loadPage(page = 1) {
  await comicsStore.loadComics(page);
  const desired = buildQuery(comicsStore.currentPage);
  if (normalize(desired) !== normalize(route.query)) {
    await router.replace({ query: desired });
  }
}

function onFiltersChange() {
  void loadPage(1);
}

function onPage(page: number) {
  void loadPage(page);
}

function applyPatch(patch: Parameters<typeof comicsStore.setFilters>[0]) {
  comicsStore.setFilters(patch);
  void loadPage(1);
}

function resetAll() {
  comicsStore.resetFilters();
  void loadPage(1);
}

const activeFilters = computed(() => {
  const filters = comicsStore.filters;
  const chips: Array<{ key: string; label: string; remove: () => void }> = [];
  if (filters.search) {
    chips.push({
      key: 'search',
      label: `Поиск: ${filters.search}`,
      remove: () => applyPatch({ search: '' }),
    });
  }
  if (filters.type) {
    chips.push({
      key: 'type',
      label: typeLabels[filters.type] ?? filters.type,
      remove: () => applyPatch({ type: '' }),
    });
  }
  if (filters.yearMin || filters.yearMax) {
    chips.push({
      key: 'years',
      label: `Годы: ${filters.yearMin || '…'}–${filters.yearMax || '…'}`,
      remove: () => applyPatch({ yearMin: '', yearMax: '' }),
    });
  }
  filters.tagIds.forEach((tagId) => {
    const tag = tagsStore.tags.find((item) => item.id === tagId);
    chips.push({
      key: `tag-${tagId}`,
      label: tag?.title ?? `Тег ${tagId}`,
      remove: () =>
        applyPatch({
          tagIds: filters.tagIds.filter((id) => id !== tagId),
        }),
    });
  });
  if (filters.sort && filters.sort !== 'newest') {
    chips.push({
      key: 'sort',
      label: 'Нестандартная сортировка',
      remove: () => applyPatch({ sort: 'newest' }),
    });
  }
  if (filters.showDrafted) {
    chips.push({
      key: 'drafts',
      label: 'Черновики',
      remove: () => applyPatch({ showDrafted: false }),
    });
  }
  return chips;
});

watch(
  () => route.query,
  (query) => {
    if (normalize(query) === normalize(buildQuery(comicsStore.currentPage))) {
      return;
    }
    readQuery(query);
    const page = Number(queryString(query.page)) || 1;
    void loadPage(page);
  },
);

onMounted(() => {
  readQuery();
  const page = Number(queryString(route.query.page)) || 1;
  void loadPage(page);
});
</script>

<template>
  <div class="catalog-page">
    <div class="content-width">
      <header class="catalog-hero glass-panel">
        <div>
          <div class="eyebrow">Библиотека</div>
          <h1 class="catalog-hero__title">Каталог комиксов</h1>
          <p class="catalog-hero__text">
            Ищите по названию, году, типу и жанрам. Комбинируйте фильтры —
            состояние сохраняется в адресной строке.
          </p>
        </div>
        <div class="catalog-hero__stats" aria-live="polite">
          <strong>{{ comicsStore.loading ? '…' : comicsStore.comics.length }}</strong>
          <span>на странице</span>
          <strong>{{ comicsStore.pagesCount }}</strong>
          <span>страниц</span>
        </div>
      </header>

      <div class="catalog-layout">
        <FilterSidebar class="catalog-sidebar" @change="onFiltersChange" />

        <section class="catalog-results" aria-label="Результаты каталога">
          <div class="catalog-toolbar">
            <div class="eyebrow">Результаты</div>
            <q-btn
              class="catalog-filters-button"
              outline
              no-caps
              icon="tune"
              label="Фильтры"
              @click="filtersOpen = true"
            />
          </div>

          <div v-if="activeFilters.length" class="catalog-chips">
            <button
              v-for="chip in activeFilters"
              :key="chip.key"
              type="button"
              class="chip catalog-chip"
              @click="chip.remove()"
            >
              {{ chip.label }}
              <q-icon name="close" size="14px" />
            </button>
          </div>

          <q-banner
            v-if="comicsStore.errorMessage"
            class="bg-negative text-white q-mb-md"
          >
            {{ comicsStore.errorMessage }}
          </q-banner>

          <div v-if="comicsStore.loading" class="catalog-grid" aria-busy="true">
            <div
              v-for="n in 8"
              :key="n"
              class="skeleton-card glass-panel"
              aria-hidden="true"
            >
              <q-skeleton type="rect" height="260px" />
              <q-skeleton type="text" />
              <q-skeleton type="text" width="60%" />
            </div>
          </div>

          <div v-else-if="comicsStore.comics.length" class="catalog-grid">
            <ComicCard
              v-for="comic in comicsStore.comics"
              :key="comic.id"
              :comic="comic"
            />
          </div>

          <div v-else class="catalog-empty glass-panel">
            <div class="catalog-empty__icon" aria-hidden="true">?</div>
            <h2>Ничего не нашлось</h2>
            <p class="muted">
              Попробуйте изменить запрос или сбросить часть фильтров.
            </p>
            <button type="button" class="btn-accent" @click="resetAll">
              Сбросить фильтры
            </button>
          </div>

          <nav
            v-if="comicsStore.pagesCount > 1"
            class="catalog-pagination"
            aria-label="Пагинация каталога"
          >
            <q-pagination
              v-model="comicsStore.currentPage"
              :max="comicsStore.pagesCount"
              :max-pages="7"
              direction-links
              boundary-links
              color="primary"
              @update:model-value="onPage"
            />
          </nav>
        </section>
      </div>
    </div>

    <q-dialog v-model="filtersOpen" position="right" full-height>
      <div class="catalog-drawer glass-panel">
        <div class="catalog-drawer__head">
          <strong>Фильтры</strong>
          <q-btn
            flat
            round
            dense
            icon="close"
            aria-label="Закрыть фильтры"
            @click="filtersOpen = false"
          />
        </div>
        <FilterSidebar @change="onFiltersChange" />
      </div>
    </q-dialog>
  </div>
</template>

<style scoped>
.catalog-page {
  padding-bottom: 32px;
}

.catalog-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 20px;
  padding: 28px 30px;
}

.catalog-hero__title {
  margin: 4px 0 8px;
  font-size: clamp(2.4rem, 5vw, 4.4rem);
}

.catalog-hero__text {
  max-width: 620px;
  margin: 0;
  color: var(--text-muted);
}

.catalog-hero__stats {
  display: grid;
  grid-template-columns: auto auto;
  gap: 2px 10px;
  flex-shrink: 0;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-strong);
  text-align: right;
  box-shadow: var(--shadow-soft);
}

.catalog-hero__stats strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 1.8rem;
  line-height: 1;
}

.catalog-hero__stats span {
  color: var(--text-muted);
  font-size: 0.78rem;
}

.catalog-layout {
  display: flex;
  align-items: flex-start;
  gap: 22px;
}

.catalog-results {
  flex: 1;
  min-width: 0;
}

.catalog-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.catalog-filters-button {
  display: none;
  border-radius: var(--radius-pill);
  color: var(--text-strong);
}

.catalog-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.catalog-chip {
  border: 0;
  cursor: pointer;
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 18px;
}

.skeleton-card {
  height: 380px;
  padding: 0;
  overflow: hidden;
}

.catalog-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 46px 24px;
  text-align: center;
}

.catalog-empty__icon {
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border: 3px solid var(--accent);
  border-radius: 50%;
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 2.4rem;
  transform: rotate(-8deg);
}

.catalog-empty h2 {
  font-size: 2rem;
}

.catalog-pagination {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

.catalog-drawer {
  width: min(360px, 92vw);
  padding: 18px;
  border-radius: 0;
  overflow-y: auto;
}

.catalog-drawer__head {
  display: none;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  color: var(--text-strong);
}

@media (max-width: 1000px) {
  .catalog-drawer__head {
    display: flex;
  }
}

@media (max-width: 1000px) {
  .catalog-sidebar {
    display: none;
  }

  .catalog-filters-button {
    display: inline-flex;
  }

  .catalog-hero {
    align-items: flex-start;
    flex-direction: column;
    padding: 22px;
  }

  .catalog-hero__stats {
    text-align: left;
  }

  .catalog-grid {
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 12px;
  }
}
</style>
