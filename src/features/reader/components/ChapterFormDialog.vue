<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import type { Chapter } from 'src/shared/types/comic';
import type { ChapterWriteInput } from 'src/features/reader/api';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    chapter?: Chapter | null;
    suggestedNumber?: number;
    busy?: boolean;
    errorMessage?: string;
  }>(),
  {
    chapter: null,
    suggestedNumber: 1,
    busy: false,
    errorMessage: '',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  submit: [input: ChapterWriteInput];
}>();

const form = reactive({
  title: '',
  number: 1,
  decimal: null as number | null,
  zip: null as File | null,
});

const isEdit = computed(() => Boolean(props.chapter));

function reset() {
  form.title = props.chapter?.title ?? '';
  form.number = props.chapter?.chapter_number ?? props.suggestedNumber;
  form.decimal = props.chapter?.chapter_decimal ?? null;
  form.zip = null;
}

watch(
  () => props.modelValue,
  (opened) => {
    if (opened) {
      reset();
    }
  },
  { immediate: true },
);

watch(
  () => props.chapter,
  () => {
    if (props.modelValue) {
      reset();
    }
  },
);

function close() {
  emit('update:modelValue', false);
}

function onSubmit() {
  if (!form.title.trim() || form.number <= 0) {
    return;
  }
  if (!isEdit.value && !form.zip) {
    return;
  }
  emit('submit', {
    title: form.title.trim(),
    number: form.number,
    decimal: form.decimal ?? 0,
    zip: form.zip ?? undefined,
  });
}
</script>

<template>
  <q-dialog
    :model-value="props.modelValue"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="chapter-dialog">
      <q-card-section>
        <div class="text-h6">
          {{ isEdit ? 'Изменить главу' : 'Новая глава' }}
        </div>
      </q-card-section>

      <q-banner v-if="props.errorMessage" class="bg-negative text-white">
        {{ props.errorMessage }}
      </q-banner>

      <q-card-section class="q-pt-none">
        <q-input
          v-model="form.title"
          outlined
          label="Название главы"
          :rules="[(val) => !!val || 'Введите название']"
        />
      </q-card-section>

      <q-card-section class="row q-col-gutter-md q-pt-none">
        <div class="col-6">
          <q-input
            v-model.number="form.number"
            outlined
            type="number"
            label="Номер главы"
            :rules="[(val) => Number(val) > 0 || 'Номер больше нуля']"
          />
        </div>
        <div class="col-6">
          <q-input
            v-model.number="form.decimal"
            outlined
            type="number"
            step="0.1"
            label="Дробная часть"
            hint="Например, 0.5 для главы 1.5"
          />
        </div>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-file
          v-model="form.zip"
          outlined
          accept=".zip,application/zip"
          :label="
            isEdit
              ? 'Новый ZIP (необязательно)'
              : 'ZIP-архив со страницами'
          "
        >
          <template #prepend>
            <q-icon name="attach_file" />
          </template>
        </q-file>
        <div v-if="isEdit" class="text-caption q-mt-xs">
          Если архив не выбран, страницы останутся прежними.
        </div>
      </q-card-section>

      <q-card-actions align="right" class="text-primary">
        <q-btn flat label="Отмена" @click="close" />
        <q-btn
          flat
          label="Сохранить"
          :loading="props.busy"
          @click="onSubmit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.chapter-dialog {
  min-width: 420px;
  max-width: 90vw;
}
</style>
