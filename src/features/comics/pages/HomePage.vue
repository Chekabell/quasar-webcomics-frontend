<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useComicsStore } from 'src/features/catalog/store';
import { comicsService } from 'src/features/comics/api';
import FeaturedHero from 'src/features/comics/components/FeaturedHero.vue';
import ComicCard from 'src/shared/components/ComicCard.vue';
import ContinueReading from 'src/features/progress/components/ContinueReading.vue';

const router = useRouter();
const comicsStore = useComicsStore();
const randomBusy = ref(false);

async function goRandom() {
  randomBusy.value = true;
  const comic = await comicsService.getRandomComic();
  randomBusy.value = false;
  if (comic) {
    await router.push({ name: 'comic', params: { comicId: comic.id } });
  }
}

onMounted(() => {
  void comicsStore.loadHomeCollections();
});
</script>

<template>
  <div class="home-page">
    <div class="content-width home">
      <FeaturedHero
        :comics="comicsStore.featured"
        :loading="comicsStore.homeLoading"
      />

      <ContinueReading />

      <section class="home-section" aria-labelledby="popular-title">
        <div class="home-section__head">
          <div>
            <div class="eyebrow">Рейтинг</div>
            <h2 id="popular-title" class="section-title">Популярное</h2>
          </div>
          <router-link
            :to="{ name: 'catalog', query: { sort: 'popular' } }"
            class="home-section__link"
          >
            Весь рейтинг
          </router-link>
        </div>

        <div v-if="comicsStore.homeLoading" class="comic-grid">
          <div v-for="n in 5" :key="n" class="skeleton-card glass-panel" />
        </div>
        <div v-else-if="comicsStore.popular.length" class="comic-grid">
          <ComicCard
            v-for="comic in comicsStore.popular"
            :key="comic.id"
            :comic="comic"
            compact
          />
        </div>
        <p v-else class="muted">Пока нет опубликованных комиксов.</p>
      </section>

      <section class="home-section" aria-labelledby="newest-title">
        <div class="home-section__head">
          <div>
            <div class="eyebrow">Свежее</div>
            <h2 id="newest-title" class="section-title">Новинки</h2>
          </div>
          <router-link
            :to="{ name: 'catalog', query: { sort: 'newest' } }"
            class="home-section__link"
          >
            Все новинки
          </router-link>
        </div>

        <div v-if="comicsStore.homeLoading" class="comic-grid">
          <div v-for="n in 5" :key="n" class="skeleton-card glass-panel" />
        </div>
        <div v-else-if="comicsStore.newest.length" class="comic-grid">
          <ComicCard
            v-for="comic in comicsStore.newest"
            :key="comic.id"
            :comic="comic"
            compact
          />
        </div>
        <p v-else class="muted">Пока нет новинок.</p>
      </section>

      <section class="random-cta glass-panel" aria-labelledby="random-title">
        <div class="random-cta__ink" aria-hidden="true">?</div>
        <div class="random-cta__text">
          <div class="eyebrow">Рулетка</div>
          <h2 id="random-title" class="section-title">Не знаете, что читать?</h2>
          <p class="muted">
            Мы бросим кубик и откроем случайный комикс из каталога.
          </p>
        </div>
        <button
          type="button"
          class="btn-accent"
          :disabled="randomBusy"
          @click="goRandom"
        >
          <q-spinner v-if="randomBusy" size="18px" />
          <q-icon v-else name="casino" />
          Случайный комикс
        </button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 30px;
  padding-bottom: 20px;
}

.home-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.home-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.home-section__link {
  color: var(--accent);
  font-size: 0.84rem;
  font-weight: 800;
  text-decoration: none;
}

.home-section__link:hover {
  text-decoration: underline;
}

.comic-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
}

.skeleton-card {
  height: 340px;
  background: var(--surface);
}

.random-cta {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 24px 28px;
  overflow: hidden;
}

.random-cta__ink {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 76px;
  height: 76px;
  border: 3px solid var(--accent);
  border-radius: 50%;
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 3rem;
  transform: rotate(-10deg);
}

.random-cta__text {
  flex: 1;
}

.random-cta__text p {
  margin: 6px 0 0;
}

@media (max-width: 1100px) {
  .comic-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .comic-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .random-cta {
    align-items: flex-start;
    flex-direction: column;
  }

  .home-section__head {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }
}
</style>
