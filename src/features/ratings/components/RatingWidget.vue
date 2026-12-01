<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'src/features/auth/store';
import { useRatingsStore } from 'src/features/ratings/store';

const props = defineProps<{
  comicId: number | string;
  published: boolean;
}>();

const $q = useQuasar();
const authStore = useAuthStore();
const ratingsStore = useRatingsStore();

const summary = computed(() => ratingsStore.summary);
const canRate = computed(
  () => authStore.isAuthenticated && props.published,
);

async function load() {
  await ratingsStore.load(props.comicId);
}

async function onRate(value: number | null) {
  if (!value) {
    return;
  }
  if (!authStore.isAuthenticated) {
    $q.notify({ message: 'Войдите, чтобы оценить комикс', color: 'warning' });
    return;
  }
  if (!props.published) {
    $q.notify({
      message: 'Оценивать можно только опубликованные комиксы',
      color: 'warning',
    });
    return;
  }
  const result = await ratingsStore.setRate(props.comicId, value);
  if (result.success) {
    $q.notify({ message: 'Оценка сохранена', color: 'green' });
  } else {
    $q.notify({ message: ratingsStore.errorMessage, color: 'negative' });
  }
}

async function clearRate() {
  const result = await ratingsStore.clearRate(props.comicId);
  if (result.success) {
    $q.notify({ message: 'Оценка удалена', color: 'green' });
  } else {
    $q.notify({ message: ratingsStore.errorMessage, color: 'negative' });
  }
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
  <div class="rating">
    <q-skeleton v-if="ratingsStore.loading" type="text" width="180px" />
    <template v-else>
      <div class="row items-center q-gutter-sm">
        <span class="rating__value">{{ summary?.rating ?? 0 }}</span>
        <q-rating
          :model-value="summary?.rating ?? 0"
          :max="5"
          size="20px"
          color="grey-6"
          color-selected="warning"
          readonly
        />
        <span class="text-caption muted">
          ({{ summary?.ratings_count ?? 0 }})
        </span>
      </div>

      <div v-if="canRate" class="row items-center q-gutter-sm q-mt-xs">
        <span class="text-caption">Ваша оценка:</span>
        <q-rating
          :model-value="summary?.my_rate ?? 0"
          :max="5"
          size="22px"
          color="grey-6"
          color-selected="warning"
          :disable="ratingsStore.saving"
          @update:model-value="onRate"
        />
        <q-btn
          v-if="summary?.my_rate"
          flat
          dense
          size="sm"
          label="Сбросить"
          :loading="ratingsStore.saving"
          @click="clearRate"
        />
      </div>
      <div v-else-if="!published" class="text-caption muted">
        Оценки доступны после публикации.
      </div>
    </template>
  </div>
</template>

<style scoped>
.rating__value {
  font-size: 1.4rem;
  font-weight: 600;
}
</style>
