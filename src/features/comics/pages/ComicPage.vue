<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';
import { useComicStore } from 'src/features/comics/store';
import { useChaptersStore } from 'src/features/reader/store';
import ChaptersList from 'src/features/reader/components/ChaptersList.vue';
import CommentsSection from 'src/features/comments/components/CommentsSection.vue';
import RatingWidget from 'src/features/ratings/components/RatingWidget.vue';

const props = defineProps<{
  comicId: string;
}>();

const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();
const comicStore = useComicStore();
const chaptersStore = useChaptersStore();

const tab = ref('chapters');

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

const comic = computed(() => comicStore.comic);

async function load() {
  const result = await comicStore.loadComic(props.comicId);
  if (result.success) {
    await chaptersStore.loadChapters(props.comicId);
  }
}

async function publish() {
  const result = await comicStore.publishComic();
  if (result.success) {
    $q.notify({ message: 'Комикс опубликован', color: 'green' });
  } else {
    $q.notify({ message: comicStore.errorMessage, color: 'negative' });
  }
}

function toReadFirstChapter() {
  const first = comic.value?.first_chapter;
  if (!first) {
    return;
  }
  void router.push({
    name: 'chapter',
    params: { comicId: props.comicId, chapterId: first.id },
  });
}

function toEdit() {
  void router.push({
    name: 'comic-edit',
    params: { comicId: props.comicId },
  });
}

function deleteComic() {
  $q.dialog({
    title: 'Удалить комикс?',
    message: 'Комикс будет скрыт из каталога. Действие необратимо через интерфейс.',
    ok: { label: 'Удалить', color: 'negative' },
    cancel: { label: 'Отмена', flat: true },
    persistent: true,
  }).onOk(() => {
    void (async () => {
      const result = await comicStore.deleteComic(props.comicId);
      if (result.success) {
        $q.notify({ message: 'Комикс удалён', color: 'green' });
        await router.push({ name: 'home' });
      } else {
        $q.notify({ message: comicStore.errorMessage, color: 'negative' });
      }
    })();
  });
}

watch(
  () => props.comicId,
  () => {
    void load();
  },
);

onMounted(() => {
  void load();
});
</script>

<template>
  <div class="comic-page content-width">
    <div v-if="comicStore.loading" class="comic-loading">
      <q-skeleton class="comic-loading__cover" type="rect" />
      <div class="comic-loading__info">
        <q-skeleton type="text" width="30%" />
        <q-skeleton type="text" height="62px" />
        <q-skeleton type="text" />
        <q-skeleton type="text" width="70%" />
      </div>
    </div>

    <div v-else-if="!comic" class="comic-missing glass-panel">
      <h1>Комикс не найден</h1>
      <p class="muted">{{ comicStore.errorMessage }}</p>
      <router-link :to="{ name: 'catalog' }" class="btn-accent">
        Вернуться в каталог
      </router-link>
    </div>

    <template v-else>
      <section class="comic-hero">
        <div class="comic-hero__cover">
          <img
            :src="comic.cover_image"
            :alt="`Обложка комикса «${comic.title}»`"
          />
          <span
            v-if="comic.status === 'draft'"
            class="comic-hero__badge"
          >
            Черновик
          </span>
        </div>

        <div class="comic-hero__info glass-panel">
          <div class="comic-hero__meta">
            <span class="chip">{{ comic.type }}</span>
            <span class="chip">{{ comic.year }}</span>
            <span class="chip">{{ comic.chapters_count }} гл.</span>
            <span class="chip">{{ comic.views_count }} просмотров</span>
          </div>

          <h1 class="comic-hero__title">{{ comic.title }}</h1>

          <RatingWidget
            :comic-id="comic.id"
            :published="comic.status === 'published'"
          />

          <p class="comic-hero__description">
            {{ comic.description || 'Описание пока не добавлено.' }}
          </p>

          <div v-if="comic.tags.length" class="comic-hero__tags">
            <span v-for="tag in comic.tags" :key="tag.id" class="chip">
              {{ tag.title }}
            </span>
          </div>

          <div class="comic-hero__actions">
            <button
              type="button"
              class="btn-accent"
              :disabled="!comic.has_chapters"
              @click="toReadFirstChapter"
            >
              <q-icon name="menu_book" />
              {{ comic.has_chapters ? 'Читать' : 'Глав пока нет' }}
            </button>

            <template v-if="canManage">
              <button type="button" class="btn-ghost" @click="toEdit">
                <q-icon name="edit" />
                Редактировать
              </button>
              <button
                v-if="comic.status === 'draft'"
                type="button"
                class="btn-ghost"
                @click="publish"
              >
                <q-icon name="publish" />
                Опубликовать
              </button>
              <button
                type="button"
                class="comic-hero__delete"
                @click="deleteComic"
              >
                Удалить
              </button>
            </template>
          </div>
        </div>
      </section>

      <section class="comic-panel glass-panel">
        <q-tabs
          v-model="tab"
          dense
          class="comic-tabs"
          active-color="primary"
          indicator-color="primary"
          align="left"
        >
          <q-tab name="chapters" label="Главы" />
          <q-tab name="comments" label="Комментарии" />
        </q-tabs>

        <q-tab-panels v-model="tab" animated class="comic-panels">
          <q-tab-panel name="chapters" class="q-pa-md">
            <ChaptersList />
          </q-tab-panel>
          <q-tab-panel name="comments" class="q-pa-md">
            <CommentsSection
              :comic-id="comic.id"
              :published="comic.status === 'published'"
            />
          </q-tab-panel>
        </q-tab-panels>
      </section>
    </template>
  </div>
</template>

<style scoped>
.comic-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-bottom: 24px;
}

.comic-loading,
.comic-hero {
  display: grid;
  grid-template-columns: minmax(220px, 320px) minmax(0, 1fr);
  gap: 26px;
}

.comic-loading__cover {
  height: 440px;
  border-radius: var(--radius-lg);
}

.comic-loading__info {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  background: var(--surface);
  border-radius: var(--radius-lg);
}

.comic-missing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 32px;
}

.comic-hero__cover {
  position: relative;
  align-self: start;
}

.comic-hero__cover img {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border: 4px solid var(--text-strong);
  border-radius: var(--radius-md);
  box-shadow: 10px 10px 0 var(--accent);
}

.comic-hero__badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  color: var(--accent-contrast);
  font-size: 0.75rem;
  font-weight: 800;
}

.comic-hero__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 28px;
}

.comic-hero__meta,
.comic-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.comic-hero__title {
  margin: 0;
  font-size: clamp(2.4rem, 5vw, 4.4rem);
  overflow-wrap: anywhere;
}

.comic-hero__description {
  max-width: 70ch;
  margin: 0;
  color: var(--text-muted);
  white-space: pre-wrap;
}

.comic-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.comic-hero__delete {
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.comic-hero__delete:hover {
  color: var(--accent);
}

.comic-panel {
  overflow: hidden;
}

.comic-tabs {
  padding: 0 10px;
  border-bottom: 1px solid var(--border);
}

.comic-panels {
  background: transparent;
  color: var(--text);
}

@media (max-width: 800px) {
  .comic-loading,
  .comic-hero {
    grid-template-columns: 1fr;
  }

  .comic-hero__cover {
    width: min(260px, 70%);
    justify-self: center;
  }

  .comic-hero__info {
    padding: 20px;
  }
}
</style>
