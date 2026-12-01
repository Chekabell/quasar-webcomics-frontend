import { reactive, ref } from 'vue';
import { defineStore } from 'pinia';
import type { ApiError } from 'src/shared/types/api';
import type { Comic } from 'src/shared/types/comic';
import {
  comicsService,
  type ComicListParams,
} from 'src/features/comics/api';

export interface CatalogFilters {
  search: string;
  type: string;
  yearMin: string;
  yearMax: string;
  tagIds: Array<number>;
  sort: string;
  showDrafted: boolean;
}

const emptyFilters = (): CatalogFilters => ({
  search: '',
  type: '',
  yearMin: '',
  yearMax: '',
  tagIds: [],
  sort: 'newest',
  showDrafted: false,
});

export const useComicsStore = defineStore('comics', () => {
  const comics = ref<Array<Comic>>([]);
  const featured = ref<Array<Comic>>([]);
  const popular = ref<Array<Comic>>([]);
  const newest = ref<Array<Comic>>([]);
  const homeLoading = ref(false);
  const filters = reactive<CatalogFilters>(emptyFilters());
  const currentPage = ref(1);
  const pagesCount = ref(1);
  const perPage = ref(10);
  const loading = ref(false);
  const featuredLoading = ref(false);
  const errorMessage = ref('');

  function toParams(page: number): ComicListParams {
    const yearMin = Number(filters.yearMin);
    const yearMax = Number(filters.yearMax);
    return {
      page,
      per_page: perPage.value,
      status: filters.showDrafted ? 'draft' : undefined,
      type: filters.type || undefined,
      year_min: Number.isFinite(yearMin) && filters.yearMin ? yearMin : undefined,
      year_max: Number.isFinite(yearMax) && filters.yearMax ? yearMax : undefined,
      tags: filters.tagIds.length ? filters.tagIds : undefined,
      search: filters.search.trim() || undefined,
      sort: filters.sort || undefined,
    };
  }

  async function loadComics(page = 1) {
    loading.value = true;
    errorMessage.value = '';
    try {
      const result = await comicsService.getComics(toParams(page));
      comics.value = result.data;
      currentPage.value = result.meta.current_page;
      pagesCount.value = result.meta.last_page;
      return { success: true, data: result };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      comics.value = [];
      pagesCount.value = 1;
      return { success: false, error };
    } finally {
      loading.value = false;
    }
  }

  async function loadFeatured() {
    featuredLoading.value = true;
    try {
      featured.value = await comicsService.getFeatured(10);
    } catch {
      featured.value = [];
    } finally {
      featuredLoading.value = false;
    }
  }

  async function loadHomeCollections() {
    homeLoading.value = true;
    try {
      const [featuredData, popularData, newestData] = await Promise.all([
        comicsService.getFeatured(6).catch(() => []),
        comicsService.getPopular(5).catch(() => []),
        comicsService.getNewest(5).catch(() => []),
      ]);
      featured.value = featuredData;
      popular.value = popularData;
      newest.value = newestData;
    } finally {
      homeLoading.value = false;
    }
  }

  async function getPage(page: number) {
    await loadComics(page);
  }

  function setFilters(patch: Partial<CatalogFilters>) {
    Object.assign(filters, patch);
    currentPage.value = 1;
  }

  function resetFilters() {
    Object.assign(filters, emptyFilters());
    currentPage.value = 1;
  }

  return {
    comics,
    featured,
    popular,
    newest,
    homeLoading,
    filters,
    currentPage,
    pagesCount,
    perPage,
    loading,
    featuredLoading,
    errorMessage,
    loadComics,
    loadFeatured,
    loadHomeCollections,
    getPage,
    setFilters,
    resetFilters,
  };
});
