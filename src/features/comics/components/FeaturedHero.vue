<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Comic } from 'src/shared/types/comic';

const props = withDefaults(
  defineProps<{
    comics: Array<Comic>;
    loading?: boolean;
  }>(),
  { loading: false },
);

const active = ref(0);
const current = computed(() => props.comics[active.value] ?? null);
const readTarget = computed(() => {
  const comic = current.value;
  if (!comic) {
    return null;
  }
  return comic.first_chapter
    ? {
        name: 'chapter',
        params: { comicId: comic.id, chapterId: comic.first_chapter.id },
      }
    : { name: 'comic', params: { comicId: comic.id } };
});

function next() {
  if (!props.comics.length) {
    return;
  }
  active.value = (active.value + 1) % props.comics.length;
}

function prev() {
  if (!props.comics.length) {
    return;
  }
  active.value =
    (active.value - 1 + props.comics.length) % props.comics.length;
}
</script>

<template>
  <section v-if="loading" class="hero glass-panel" aria-busy="true">
    <div class="hero__content">
      <q-skeleton type="text" width="120px" />
      <q-skeleton type="text" height="64px" />
      <q-skeleton type="text" width="80%" />
      <q-skeleton type="text" width="60%" />
    </div>
    <q-skeleton class="hero__cover-skeleton" type="rect" />
  </section>

  <section v-else-if="current" class="hero glass-panel">
    <div class="hero__content">
      <div class="eyebrow">Выбор редакции</div>
      <h1 class="hero__title">{{ current.title }}</h1>
      <p class="hero__description">{{ current.description }}</p>

      <div class="hero__meta">
        <span class="chip">{{ current.type }}</span>
        <span class="chip">{{ current.year }}</span>
        <span class="chip">★ {{ current.rating }}</span>
        <span class="chip">{{ current.chapters_count }} гл.</span>
      </div>

      <div class="hero__actions">
        <router-link v-if="readTarget" :to="readTarget" class="btn-accent">
          <q-icon name="play_arrow" />
          Читать
        </router-link>
        <router-link
          :to="{ name: 'comic', params: { comicId: current.id } }"
          class="btn-ghost"
        >
          Подробнее
        </router-link>
      </div>

      <div class="hero__controls">
        <button type="button" class="hero__arrow" aria-label="Предыдущая рекомендация" @click="prev">
          <q-icon name="chevron_left" size="22px" />
        </button>
        <div class="hero__dots" role="tablist" aria-label="Рекомендации">
          <button
            v-for="(comic, index) in comics"
            :key="comic.id"
            type="button"
            class="hero__dot"
            :class="{ 'is-active': index === active }"
            role="tab"
            :aria-selected="index === active"
            :aria-label="`Показать «${comic.title}»`"
            @click="active = index"
          />
        </div>
        <button type="button" class="hero__arrow" aria-label="Следующая рекомендация" @click="next">
          <q-icon name="chevron_right" size="22px" />
        </button>
      </div>
    </div>

    <router-link
      :to="{ name: 'comic', params: { comicId: current.id } }"
      class="hero__cover"
      :aria-label="`Открыть комикс ${current.title}`"
    >
      <span class="hero__stamp" aria-hidden="true">FEATURED</span>
      <img
        :src="current.cover_image"
        :alt="`Обложка комикса «${current.title}»`"
        loading="eager"
        decoding="async"
        fetchpriority="high"
      />
      <span class="hero__cover-halftone" aria-hidden="true" />
    </router-link>
  </section>

  <section v-else class="hero glass-panel hero--empty">
    <div>
      <div class="eyebrow">Пока пусто</div>
      <h1 class="hero__title">Комиксы скоро появятся</h1>
      <p class="muted">Загляните в каталог или создайте первый комикс.</p>
      <router-link :to="{ name: 'catalog' }" class="btn-accent">
        В каталог
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(260px, 0.9fr);
  gap: 28px;
  padding: 34px;
  overflow: hidden;
}

.hero__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
}

.hero__title {
  margin: 8px 0 12px;
  font-size: clamp(2.6rem, 6vw, 5.4rem);
  overflow-wrap: anywhere;
}

.hero__description {
  display: -webkit-box;
  overflow: hidden;
  max-width: 620px;
  margin: 0 0 16px;
  color: var(--text-muted);
  font-size: 1rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.hero__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 20px;
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero__controls {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 26px;
}

.hero__arrow {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  background: transparent;
  color: var(--text-strong);
  cursor: pointer;
}

.hero__arrow:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.hero__dots {
  display: flex;
  gap: 6px;
}

.hero__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--border-strong);
  cursor: pointer;
}

.hero__dot.is-active {
  width: 24px;
  border-radius: var(--radius-pill);
  background: var(--accent);
}

.hero__cover {
  position: relative;
  align-self: center;
  justify-self: center;
  width: min(330px, 100%);
  transform: rotate(2deg);
  transition: transform var(--transition-base);
}

.hero__cover:hover {
  transform: rotate(0) translateY(-4px);
}

.hero__cover img {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border: 4px solid var(--text-strong);
  border-radius: 14px;
  box-shadow: 12px 12px 0 var(--accent);
}

.hero__stamp {
  position: absolute;
  top: -14px;
  left: -18px;
  z-index: 2;
  padding: 5px 12px;
  border: 2px solid var(--text-strong);
  border-radius: 6px;
  background: var(--accent);
  color: var(--accent-contrast);
  font-family: var(--font-display);
  font-size: 1.3rem;
  letter-spacing: 0.08em;
  transform: rotate(-9deg);
}

.hero__cover-halftone {
  position: absolute;
  right: -18px;
  bottom: -18px;
  width: 140px;
  height: 140px;
  background-image: radial-gradient(var(--accent) 1.2px, transparent 1.3px);
  background-size: 10px 10px;
  opacity: 0.55;
  z-index: -1;
}

.hero__cover-skeleton {
  width: min(330px, 100%);
  height: 420px;
  justify-self: center;
}

.hero--empty {
  display: block;
  padding: 40px;
}

@media (max-width: 900px) {
  .hero {
    grid-template-columns: 1fr;
    padding: 22px;
  }

  .hero__cover {
    width: min(220px, 70%);
  }

  .hero__title {
    font-size: clamp(2.1rem, 10vw, 3.4rem);
  }
}
</style>
