<script setup lang="ts">
import type { Comic } from 'src/shared/types/comic';

const props = withDefaults(
  defineProps<{
    comic: Comic;
    progress?: number | null;
    compact?: boolean;
  }>(),
  { progress: null, compact: false },
);
</script>

<template>
  <router-link
    :to="{ name: 'comic', params: { comicId: props.comic.id } }"
    class="comic-card glass-panel glass-panel--compact"
    :class="{ 'comic-card--compact': props.compact }"
    :aria-label="`Открыть комикс ${props.comic.title}`"
  >
    <div class="comic-card__cover">
      <img
        :src="props.comic.cover_image"
        :alt="`Обложка комикса «${props.comic.title}»`"
        loading="lazy"
        decoding="async"
      />
      <span class="comic-card__rating" aria-label="Рейтинг">
        <q-icon name="star" size="14px" aria-hidden="true" />
        {{ props.comic.rating }}
      </span>
      <span
        v-if="props.comic.status === 'draft'"
        class="comic-card__status"
      >
        Черновик
      </span>
      <div v-if="props.progress != null" class="comic-card__progress">
        <q-linear-progress
          :value="props.progress"
          color="accent"
          track-color="transparent"
          rounded
        />
      </div>
    </div>

    <div class="comic-card__body">
      <h3 class="comic-card__title">{{ props.comic.title }}</h3>
      <div class="comic-card__meta">
        <span>{{ props.comic.type }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ props.comic.year }}</span>
        <span v-if="props.comic.chapters_count" aria-hidden="true">·</span>
        <span v-if="props.comic.chapters_count">
          {{ props.comic.chapters_count }} гл.
        </span>
      </div>
      <p v-if="!props.compact" class="comic-card__description">
        {{ props.comic.description }}
      </p>
      <div v-if="!props.compact && props.comic.tags.length" class="comic-card__tags">
        <span v-for="tag in props.comic.tags.slice(0, 2)" :key="tag.id" class="chip">
          {{ tag.title }}
        </span>
      </div>
    </div>
  </router-link>
</template>

<style scoped>
.comic-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--text);
  text-decoration: none;
  background: var(--surface-strong);
  content-visibility: auto;
  contain-intrinsic-size: 360px;
  transition:
    transform var(--transition-base),
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.comic-card:hover {
  border-color: var(--accent);
  transform: translateY(-4px);
  box-shadow: 0 26px 60px rgba(0, 0, 0, 0.35);
}

.comic-card:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

.comic-card__cover {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: var(--surface-solid);
}

.comic-card__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 400ms ease;
}

@media (pointer: coarse) {
  .comic-card {
    box-shadow: var(--shadow-soft);
  }

  .comic-card:hover {
    transform: none;
  }

  .comic-card:hover .comic-card__cover img {
    transform: none;
  }
}

.comic-card:hover .comic-card__cover img {
  transform: scale(1.04);
}

.comic-card__cover::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 52%, rgba(4, 6, 10, 0.82));
  content: '';
}

.comic-card__rating {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 9px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-pill);
  background: rgba(8, 11, 18, 0.72);
  color: #fff8ec;
  font-size: 0.78rem;
  font-weight: 800;
}

.comic-card__status {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1;
  padding: 4px 9px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  color: var(--accent-contrast);
  font-size: 0.72rem;
  font-weight: 800;
}

.comic-card__progress {
  position: absolute;
  right: 10px;
  bottom: 10px;
  left: 10px;
  z-index: 1;
}

.comic-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px 16px;
}

.comic-card__title {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--text-strong);
  font-family: var(--font-display);
  font-size: 1.55rem;
  line-height: 1.05;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.comic-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 700;
}

.comic-card__description {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--text-muted);
  font-size: 0.86rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.comic-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: auto;
  padding-top: 6px;
}

.comic-card__tags .chip {
  font-size: 0.72rem;
}

.comic-card--compact .comic-card__title {
  font-size: 1.25rem;
}
</style>
