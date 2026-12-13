<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import type { ApiError } from 'src/shared/types/api';
import type { Tag } from 'src/shared/types/comic';
import { useTagsListStore } from 'src/features/catalog/tagsStore';
import type { TagWriteInput } from 'src/features/catalog/api';

const props = defineProps<{ modelValue: boolean }>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const $q = useQuasar();
const tagsStore = useTagsListStore();

const form = reactive<TagWriteInput>({ title: '', description: '' });
const editingId = ref<number | null>(null);
const formError = ref('');
const submitting = ref(false);
const deletingId = ref<number | null>(null);

const isEditing = computed(() => editingId.value !== null);
const formTitle = computed(() =>
  isEditing.value ? 'Редактировать тег' : 'Новый тег',
);

function resetForm() {
  form.title = '';
  form.description = '';
  editingId.value = null;
  formError.value = '';
}

function close() {
  emit('update:modelValue', false);
}

function messageOf(error: unknown): string {
  return (error as ApiError | undefined)?.userMessage ?? 'Не удалось выполнить действие';
}

watch(
  () => props.modelValue,
  (opened) => {
    if (!opened) {
      return;
    }
    resetForm();
    void tagsStore.loadTags(true);
  },
);

function startEdit(tag: Tag) {
  editingId.value = tag.id;
  form.title = tag.title;
  form.description = tag.description;
  formError.value = '';
}

async function onSubmit() {
  const title = form.title.trim();
  if (!title || submitting.value) {
    return;
  }

  submitting.value = true;
  formError.value = '';
  const input: TagWriteInput = {
    title,
    description: form.description.trim(),
  };
  const result =
    editingId.value !== null
      ? await tagsStore.updateTag(editingId.value, input)
      : await tagsStore.createTag(input);
  submitting.value = false;

  if (!result.success) {
    formError.value = messageOf(result.error);
    return;
  }

  $q.notify({
    message: isEditing.value ? 'Тег обновлён' : 'Тег создан',
    color: 'green',
  });
  resetForm();
}

function retryLoad() {
  void tagsStore.loadTags(true);
}

function confirmDelete(tag: Tag) {
  $q.dialog({
    title: 'Удалить тег?',
    message: `Тег «${tag.title}» будет удалён безвозвратно.`,
    cancel: { label: 'Отмена', flat: true },
    ok: { label: 'Удалить', color: 'negative' },
    persistent: true,
  }).onOk(() => {
    void removeTag(tag);
  });
}

async function removeTag(tag: Tag) {
  deletingId.value = tag.id;
  const result = await tagsStore.deleteTag(tag.id);
  deletingId.value = null;

  if (!result.success) {
    $q.notify({ message: messageOf(result.error), color: 'negative' });
    return;
  }

  if (editingId.value === tag.id) {
    resetForm();
  }
  $q.notify({ message: 'Тег удалён', color: 'green' });
}
</script>

<template>
  <q-dialog
    :model-value="props.modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="tag-admin">
      <q-card-section class="tag-admin__head">
        <div>
          <h2 class="tag-admin__title">Управление тегами</h2>
          <p class="tag-admin__hint muted">
            Создавайте и редактируйте теги каталога. Тег, используемый в
            комиксах, удалить нельзя.
          </p>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Закрыть управление тегами"
          @click="close"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="tag-admin__body">
        <section class="tag-admin__form" aria-labelledby="tag-form-title">
          <h3 id="tag-form-title" class="tag-admin__subtitle">
            {{ formTitle }}
          </h3>

          <q-form class="tag-admin__fields" @submit.prevent="onSubmit">
            <q-input
              v-model="form.title"
              dense
              outlined
              label="Название тега"
              maxlength="100"
              counter
              autocomplete="off"
              :rules="[
                (val) => Boolean(String(val).trim()) || 'Введите название',
              ]"
            />
            <q-input
              v-model="form.description"
              dense
              outlined
              type="textarea"
              autogrow
              label="Описание"
              maxlength="300"
              counter
              hint="Необязательно: короткое пояснение для читателей"
            />

            <q-banner
              v-if="formError"
              class="tag-admin__feedback bg-negative text-white"
              role="alert"
            >
              {{ formError }}
            </q-banner>

            <div class="tag-admin__form-actions">
              <q-btn
                type="submit"
                unelevated
                no-caps
                color="primary"
                :label="isEditing ? 'Сохранить' : 'Создать'"
                :loading="submitting"
                :disable="!form.title.trim()"
              />
              <q-btn
                v-if="isEditing"
                flat
                no-caps
                label="Отмена"
                @click="resetForm"
              />
            </div>
          </q-form>
        </section>

        <section class="tag-admin__list" aria-labelledby="tag-list-title">
          <h3 id="tag-list-title" class="tag-admin__subtitle">
            Все теги
            <span class="muted">({{ tagsStore.tags.length }})</span>
          </h3>

          <div
            v-if="tagsStore.loading && !tagsStore.tags.length"
            class="tag-admin__status"
            aria-live="polite"
          >
            <q-spinner color="primary" size="22px" />
            <span>Загрузка тегов…</span>
          </div>

          <q-banner
            v-if="tagsStore.loadError"
            class="bg-negative text-white"
            role="alert"
          >
            {{ tagsStore.loadError }}
            <template #action>
              <q-btn flat no-caps label="Повторить" @click="retryLoad" />
            </template>
          </q-banner>

          <q-list
            v-if="
              tagsStore.tags.length ||
              (!tagsStore.loading && !tagsStore.loadError)
            "
            separator
            class="tag-admin__items"
          >
            <q-item v-for="tag in tagsStore.tags" :key="tag.id">
              <q-item-section>
                <q-item-label class="tag-admin__tag-title">
                  {{ tag.title }}
                </q-item-label>
                <q-item-label caption>
                  {{ tag.description || 'Без описания' }}
                </q-item-label>
                <q-item-label caption>
                  Используется: {{ tag.usage_count }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <div class="tag-admin__row-actions">
                  <q-btn
                    flat
                    round
                    dense
                    icon="edit"
                    :aria-label="`Редактировать тег ${tag.title}`"
                    @click="startEdit(tag)"
                  />
                  <q-btn
                    flat
                    round
                    dense
                    icon="delete"
                    color="negative"
                    :loading="deletingId === tag.id"
                    :aria-label="`Удалить тег ${tag.title}`"
                    @click="confirmDelete(tag)"
                  />
                </div>
              </q-item-section>
            </q-item>

            <q-item v-if="!tagsStore.tags.length">
              <q-item-section class="muted">
                Тегов пока нет — создайте первый.
              </q-item-section>
            </q-item>
          </q-list>
        </section>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <q-btn flat no-caps label="Закрыть" @click="close" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.tag-admin {
  display: flex;
  flex-direction: column;
  width: min(760px, 94vw);
  max-height: 88vh;
  overflow: hidden;
  background: var(--surface-strong);
  color: var(--text);
}

.tag-admin__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.tag-admin__title {
  font-size: 1.7rem;
}

.tag-admin__hint {
  max-width: 540px;
  margin: 4px 0 0;
  font-size: 0.86rem;
}

.tag-admin__body {
  display: grid;
  grid-template-columns: minmax(220px, 0.9fr) minmax(0, 1.3fr);
  gap: 24px;
  overflow-y: auto;
}

.tag-admin__fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tag-admin__subtitle {
  margin: 0 0 10px;
  font-size: 1.2rem;
}

.tag-admin__status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 4px;
  color: var(--text-muted);
}

.tag-admin__feedback {
  border-radius: var(--radius-sm);
}

.tag-admin__form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-admin__items {
  max-height: 48vh;
  overflow-y: auto;
  background: transparent;
}

.tag-admin__tag-title {
  color: var(--text-strong);
  font-weight: 800;
}

.tag-admin__row-actions {
  display: flex;
  gap: 2px;
}

@media (max-width: 640px) {
  .tag-admin__body {
    grid-template-columns: 1fr;
    gap: 18px;
  }

  .tag-admin__items {
    max-height: none;
  }
}
</style>
