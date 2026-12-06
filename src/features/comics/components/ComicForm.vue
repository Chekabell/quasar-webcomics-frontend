<script setup lang="ts">
import { computed, onUnmounted, reactive, ref } from 'vue';
import type { QFile } from 'quasar';
import { useTagsListStore } from 'src/features/catalog/tagsStore';
import type { ComicWriteInput } from 'src/features/comics/api';
import AiTagSuggestions from 'src/features/comics/components/AiTagSuggestions.vue';

export interface ComicFormInitial {
  title?: string | undefined;
  description?: string | undefined;
  year?: number | string | undefined;
  type?: string | undefined;
  tagIds?: Array<number> | undefined;
  coverUrl?: string | undefined;
}

const props = withDefaults(
  defineProps<{
    initial?: ComicFormInitial;
    comicId?: number | null;
    submitLabel?: string;
    busy?: boolean;
    errorMessage?: string;
  }>(),
  {
    initial: () => ({}),
    comicId: null,
    submitLabel: 'Сохранить',
    busy: false,
    errorMessage: '',
  },
);

const emit = defineEmits<{
  submit: [input: ComicWriteInput];
  cancel: [];
}>();

const tagsStore = useTagsListStore();
const types = ['манга', 'манхва', 'маньхуа', 'западное', 'другое'];

const form = reactive({
  title: props.initial.title ?? '',
  description: props.initial.description ?? '',
  year: String(props.initial.year ?? new Date().getFullYear()),
  type: props.initial.type ?? '',
  tagIds: [...(props.initial.tagIds ?? [])],
});

const coverFile = ref<File | undefined>();
const fileInput = ref<QFile | null>(null);
const preview = ref(props.initial.coverUrl ?? '');
let objectUrl = '';

const maxYear = new Date().getFullYear() + 1;

const tagOptions = computed(() => tagsStore.tags);
const yearNumber = computed(() => Number(form.year));

void tagsStore.loadTags();

function openFileDialog() {
  fileInput.value?.pickFiles();
}

function onFileSelected(file: File | null) {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = '';
  }
  if (!file) {
    coverFile.value = undefined;
    preview.value = props.initial.coverUrl ?? '';
    return;
  }
  coverFile.value = file;
  objectUrl = URL.createObjectURL(file);
  preview.value = objectUrl;
}

function removeSelectedCover(event: Event) {
  event.stopPropagation();
  onFileSelected(null);
}

function onSubmit() {
  if (!form.title.trim() || !form.type) {
    return;
  }
  if (
    !Number.isInteger(yearNumber.value) ||
    yearNumber.value < 1900 ||
    yearNumber.value > maxYear
  ) {
    return;
  }
  emit('submit', {
    title: form.title.trim(),
    description: form.description,
    year: String(yearNumber.value),
    type: form.type,
    tagIds: form.tagIds,
    coverFile: coverFile.value,
  });
}

onUnmounted(() => {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
  }
});
</script>

<template>
  <q-form class="comic-form" @submit.prevent="onSubmit">
    <q-banner v-if="props.errorMessage" class="bg-negative text-white q-mb-md">
      {{ props.errorMessage }}
    </q-banner>

    <div class="comic-form__body">
      <div
        class="comic-form__cover"
        :style="`background-image: url(${preview || ''})`"
        @click="openFileDialog"
      >
        <q-file
          ref="fileInput"
          v-model="coverFile"
          style="display: none"
          accept="image/jpeg,image/png,image/webp"
          @update:model-value="onFileSelected"
        />
        <q-btn
          v-if="preview"
          round
          dense
          flat
          icon="close"
          class="comic-form__remove"
          size="sm"
          @click="removeSelectedCover"
        >
          <q-tooltip>Убрать выбранную обложку</q-tooltip>
        </q-btn>
        <div v-else class="comic-form__placeholder">
          <q-icon name="add_photo_alternate" size="3em" />
          <div class="text-caption q-mt-sm">Добавить обложку</div>
        </div>
      </div>

      <div class="comic-form__fields">
        <q-input
          v-model="form.title"
          filled
          color="primary"
          label="Название комикса"
          :rules="[(val) => !!val || 'Введите название']"
        />
        <q-input
          v-model="form.description"
          filled
          type="textarea"
          color="primary"
          label="Описание"
        />
        <div class="row q-col-gutter-md">
          <div class="col-6">
            <q-input
              v-model="form.year"
              filled
              type="number"
              color="primary"
              label="Год начала выпуска"
              :rules="[
                (val) =>
                  (Number(val) >= 1900 && Number(val) <= maxYear) ||
                  `Год от 1900 до ${maxYear}`,
              ]"
            />
          </div>
          <div class="col-6">
            <q-select
              v-model="form.type"
              filled
              :options="types"
              color="primary"
              label="Тип комикса"
              :rules="[(val) => !!val || 'Выберите тип']"
            />
          </div>
        </div>

        <q-select
          v-model="form.tagIds"
          filled
          multiple
          use-chips
          emit-value
          map-options
          :options="tagOptions"
          option-value="id"
          option-label="title"
          color="primary"
          label="Теги"
        />

        <AiTagSuggestions
          v-model:tag-ids="form.tagIds"
          :comic-id="props.comicId"
        />

        <div class="row justify-end q-gutter-sm q-mt-md">
          <q-btn
            v-if="props.initial.title"
            flat
            color="primary"
            label="Отмена"
            @click="emit('cancel')"
          />
          <q-btn
            type="submit"
            color="accent"
            :label="props.submitLabel"
            :loading="props.busy"
          />
        </div>
      </div>
    </div>
  </q-form>
</template>

<style lang="scss" scoped>
.comic-form {
  width: 100%;
  color: var(--text);

  &__body {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 20px;
  }

  &__cover {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 30%;
    min-height: 400px;
    overflow: hidden;
    cursor: pointer;
    background-color: var(--surface-solid);
    background-position: center;
    background-repeat: no-repeat;
    background-size: cover;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-soft);

    &:hover {
      box-shadow:
        inset 0 0 20px var(--accent-soft),
        0 10px 25px rgba(0, 0, 0, 0.25);
    }
  }

  &__remove {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 10;
    color: var(--text);
    background: rgba(0, 0, 0, 0.6);
  }

  &__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px;
    color: var(--text-muted);
    text-align: center;
  }

  &__fields {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 10px;
  }

  @media (max-width: 768px) {
    &__body {
      flex-direction: column;
    }

    &__cover {
      width: 100%;
      min-height: 260px;
    }
  }
}
</style>
