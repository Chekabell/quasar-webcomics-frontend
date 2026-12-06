<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useId,
  watch,
} from 'vue';
import type { ApiError } from 'src/shared/types/api';
import type { TagSuggestion } from 'src/shared/types/ai';
import { useComicStore } from 'src/features/comics/store';

const POLL_INTERVAL_MS = 1500;

type AcceptOutcome = 'accepted' | 'removed' | 'failed';

const props = defineProps<{
  comicId: number | null;
  tagIds: Array<number>;
}>();

const emit = defineEmits<{
  'update:tagIds': [tagIds: Array<number>];
}>();

const comicStore = useComicStore();
const titleId = useId();
const statusRegion = ref<HTMLElement | null>(null);

const localTagIds = ref<Array<number>>([...props.tagIds]);
const submittingIds = ref<Array<number>>([]);
const acceptingAll = ref(false);
const pollingActive = ref(false);
const conflictNotice = ref(false);
const actionError = ref('');
const sawSuggestions = ref(false);

let pollTimer: ReturnType<typeof setTimeout> | null = null;
let mounted = false;

watch(
  () => props.tagIds,
  (ids) => {
    localTagIds.value = [...ids];
  },
  { deep: true },
);

const pendingSuggestions = computed(() =>
  comicStore.suggestions.filter((suggestion) => suggestion.status === 'pending'),
);
watch(pendingSuggestions, (items) => {
  if (items.length) {
    sawSuggestions.value = true;
  }
});
const requesting = computed(() => comicStore.autotagLoading);
const actionInProgress = computed(
  () => acceptingAll.value || submittingIds.value.length > 0,
);
const requestDisabled = computed(
  () =>
    props.comicId === null ||
    requesting.value ||
    pollingActive.value ||
    actionInProgress.value,
);
const runIsActive = computed(
  () =>
    comicStore.runStatus === 'pending' || comicStore.runStatus === 'running',
);

const requestLabel = computed(() => {
  if (requesting.value) {
    return 'Запускаем…';
  }
  if (pollingActive.value) {
    return 'Ищу теги…';
  }
  if (comicStore.runStatus === 'ready') {
    return 'Предложить ещё раз';
  }
  return 'Предложить теги';
});

const statusText = computed(() => {
  if (requesting.value) {
    return 'Запускаем подбор тегов…';
  }
  if (acceptingAll.value) {
    return 'Принимаем подсказки…';
  }
  if (submittingIds.value.length > 0) {
    return 'Применяем выбранный тег…';
  }
  if (actionError.value) {
    return actionError.value;
  }
  if (comicStore.suggestionsError) {
    return conflictNotice.value
      ? 'Подбор уже выполняется, но не удалось получить подсказки.'
      : comicStore.suggestionsError;
  }
  if (pollingActive.value) {
    return conflictNotice.value
      ? 'Подбор уже выполняется — ждём подсказки.'
      : 'Ищем теги… Обычно это занимает несколько секунд.';
  }
  if (comicStore.runStatus === 'failed') {
    return comicStore.runError
      ? `Причина: ${comicStore.runError}`
      : 'Не удалось получить подсказки. Попробуйте ещё раз.';
  }
  if (comicStore.runStatus === 'ready') {
    if (pendingSuggestions.value.length) {
      return 'Подсказки готовы. Примите нужные теги — они добавятся в форму.';
    }
    return sawSuggestions.value
      ? 'Все подсказки обработаны. Не забудьте сохранить комикс.'
      : 'Новых подсказок нет.';
  }
  return '';
});

function confidencePercent(confidence: number): number {
  const value = Number.isFinite(confidence) ? confidence : 0;
  return Math.round(Math.min(Math.max(value, 0), 1) * 100);
}

function errorStatus(error: unknown): number | undefined {
  return (error as ApiError | undefined)?.status;
}

/** После удаления чипа фокус не должен проваливаться в body. */
async function focusStatus() {
  await nextTick();
  statusRegion.value?.focus();
}

function clearPollTimer() {
  if (pollTimer !== null) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
  pollingActive.value = false;
}

function schedulePoll() {
  clearPollTimer();
  if (!mounted || props.comicId === null || !runIsActive.value) {
    return;
  }
  pollingActive.value = true;
  pollTimer = setTimeout(() => {
    pollTimer = null;
    void pollOnce();
  }, POLL_INTERVAL_MS);
}

async function pollOnce() {
  const id = props.comicId;
  if (!mounted || id === null) {
    clearPollTimer();
    return;
  }
  pollingActive.value = true;
  const result = await comicStore.loadTagSuggestions(id);
  if (!mounted) {
    clearPollTimer();
    return;
  }
  if (props.comicId !== id) {
    // Комикс сменился, новый контекст сам запустит свой цикл.
    return;
  }
  if (!result.success) {
    if (result.skipped) {
      // Предыдущий GET ещё в полёте — просто ждём следующий тик.
      schedulePoll();
    } else {
      // Сеть/права: прекращаем polling, кнопка снова доступна для повтора.
      clearPollTimer();
    }
    return;
  }
  if (runIsActive.value) {
    schedulePoll();
  } else {
    clearPollTimer();
  }
}

async function loadInitialSuggestions() {
  const id = props.comicId;
  if (!mounted || id === null) {
    return;
  }
  const result = await comicStore.loadTagSuggestions(id);
  if (!mounted || props.comicId !== id) {
    return;
  }
  if (result.success && runIsActive.value) {
    // Страница перезагружена во время прогона — продолжаем опрос.
    schedulePoll();
  }
}

async function init() {
  await comicStore.loadAiStatus();
  if (!mounted || !comicStore.aiEnabled) {
    return;
  }
  await loadInitialSuggestions();
}

function addTagId(tagId: number) {
  if (localTagIds.value.includes(tagId)) {
    return;
  }
  localTagIds.value = [...localTagIds.value, tagId];
  emit('update:tagIds', [...localTagIds.value]);
}

function setSubmitting(id: number, value: boolean) {
  if (value) {
    if (!submittingIds.value.includes(id)) {
      submittingIds.value = [...submittingIds.value, id];
    }
    return;
  }
  submittingIds.value = submittingIds.value.filter((item) => item !== id);
}

function isSuggestionBusy(): boolean {
  return actionInProgress.value || requesting.value || pollingActive.value;
}

async function performAccept(
  suggestion: TagSuggestion,
): Promise<AcceptOutcome> {
  const id = props.comicId;
  if (id === null) {
    return 'failed';
  }
  const result = await comicStore.acceptTagSuggestion(id, suggestion.id);
  if (!result.success) {
    // Store уже убрал чип, если бэкенд ответил 404/409.
    const status = errorStatus(result.error);
    return status === 404 || status === 409 ? 'removed' : 'failed';
  }
  // Пока шёл запрос, могли сменить комикс или уйти со страницы.
  if (!mounted || props.comicId !== id) {
    return 'failed';
  }
  addTagId(result.data.tag.id);
  return 'accepted';
}

async function acceptSuggestion(suggestion: TagSuggestion) {
  const comicId = props.comicId;
  if (
    comicId === null ||
    actionInProgress.value ||
    requesting.value ||
    pollingActive.value
  ) {
    return;
  }
  actionError.value = '';
  setSubmitting(suggestion.id, true);
  // Кнопка сейчас станет disabled — сразу уводим фокус на живой статус.
  await focusStatus();
  const outcome = await performAccept(suggestion);
  setSubmitting(suggestion.id, false);
  if (!mounted || props.comicId !== comicId) {
    return;
  }
  if (outcome === 'failed') {
    actionError.value = 'Не удалось принять подсказку.';
    return;
  }
  if (outcome === 'removed') {
    actionError.value = 'Подсказка уже неактуальна — список обновлён.';
  }
}

async function rejectSuggestion(suggestion: TagSuggestion) {
  const id = props.comicId;
  if (
    id === null ||
    actionInProgress.value ||
    requesting.value ||
    pollingActive.value
  ) {
    return;
  }
  actionError.value = '';
  setSubmitting(suggestion.id, true);
  // Кнопка сейчас станет disabled — сразу уводим фокус на живой статус.
  await focusStatus();
  const result = await comicStore.rejectTagSuggestion(id, suggestion.id);
  setSubmitting(suggestion.id, false);
  if (!mounted || props.comicId !== id) {
    return;
  }
  if (result.success) {
    return;
  }
  const status = errorStatus(result.error);
  if (status === 404 || status === 409) {
    actionError.value = 'Подсказка уже неактуальна — список обновлён.';
    return;
  }
  actionError.value = 'Не удалось отклонить подсказку.';
}

async function acceptAll() {
  const comicId = props.comicId;
  if (
    comicId === null ||
    acceptingAll.value ||
    requesting.value ||
    pollingActive.value ||
    pendingSuggestions.value.length === 0
  ) {
    return;
  }
  actionError.value = '';
  acceptingAll.value = true;
  // Кнопка станет disabled на всё время операции; фокус — на статус.
  await focusStatus();
  let failed = false;
  try {
    // Ошибка на одной подсказке не должна останавливать остальные.
    for (const suggestion of [...pendingSuggestions.value]) {
      if (!mounted || props.comicId !== comicId) {
        break;
      }
      const outcome = await performAccept(suggestion);
      if (outcome === 'failed') {
        failed = true;
      }
    }
  } finally {
    acceptingAll.value = false;
  }
  if (failed && mounted && props.comicId === comicId) {
    actionError.value = 'Не удалось принять часть подсказок.';
  }
}

async function requestSuggestions() {
  const id = props.comicId;
  if (id === null || requestDisabled.value) {
    return;
  }
  actionError.value = '';
  conflictNotice.value = false;
  // Запускаем запрос до переноса фокуса: autotagLoading сразу блокирует кнопку
  // от повторного клика, а фокус переезжает на живой статус.
  const requestPromise = comicStore.requestAutotag(id);
  await focusStatus();
  const result = await requestPromise;
  if (!mounted || props.comicId !== id) {
    return;
  }
  if (result.success) {
    sawSuggestions.value = false;
    clearPollTimer();
    await pollOnce();
    return;
  }
  const status = errorStatus(result.error);
  if (status === 409) {
    // Прогон уже идёт: это не ошибка, просто продолжаем опрос.
    conflictNotice.value = true;
    clearPollTimer();
    await pollOnce();
    return;
  }
  if (status === 422) {
    actionError.value = 'AI выключен — подсказки сейчас недоступны.';
    return;
  }
  actionError.value =
    status === undefined
      ? 'Не удалось запустить подбор тегов. Проверьте соединение.'
      : 'Не удалось запустить подбор тегов.';
}

onMounted(() => {
  mounted = true;
  comicStore.setAiComic(props.comicId);
  void init();
});

watch(
  () => props.comicId,
  (id) => {
    clearPollTimer();
    conflictNotice.value = false;
    actionError.value = '';
    sawSuggestions.value = false;
    submittingIds.value = [];
    acceptingAll.value = false;
    comicStore.setAiComic(id);
    if (mounted) {
      void init();
    }
  },
);

onUnmounted(() => {
  mounted = false;
  clearPollTimer();
  comicStore.resetAiSuggestions();
});
</script>

<template>
  <section
    v-if="comicStore.aiEnabled"
    class="ai-tags"
    :aria-labelledby="titleId"
  >
    <h2 :id="titleId" class="ai-tags__title">
      <q-icon name="auto_awesome" size="16px" aria-hidden="true" />
      AI-теги
    </h2>

    <p v-if="props.comicId === null" class="ai-tags__hint">
      AI-теги доступны в режиме редактирования комикса: сохраните его и откройте
      «Редактировать».
    </p>

    <template v-else>
      <p class="ai-tags__hint">
        AI подберёт теги по названию и описанию. Ничего не применится без
        вашего подтверждения.
      </p>

      <div class="ai-tags__toolbar">
        <button
          type="button"
          class="btn-accent ai-tags__request"
          :disabled="requestDisabled"
          :aria-busy="requesting || pollingActive"
          @click="requestSuggestions"
        >
          <q-icon
            :name="requesting || pollingActive ? 'hourglass_top' : 'auto_awesome'"
            aria-hidden="true"
          />
          {{ requestLabel }}
        </button>
      </div>

      <p
        ref="statusRegion"
        class="ai-tags__status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        tabindex="-1"
      >
        {{ statusText }}
      </p>

      <template v-if="pendingSuggestions.length">
        <ul class="ai-tags__list" aria-label="Предложенные теги">
          <li
            v-for="suggestion in pendingSuggestions"
            :key="suggestion.id"
            class="ai-tags__item"
          >
            <div class="ai-tags__info">
              <div class="ai-tags__chip-row">
                <span class="chip ai-tags__tag">{{ suggestion.tag_title }}</span>
                <span class="ai-tags__confidence">
                  <span class="visually-hidden">Уверенность </span>
                  {{ confidencePercent(suggestion.confidence) }}%
                </span>
              </div>
              <p v-if="suggestion.reason" class="ai-tags__reason">
                {{ suggestion.reason }}
              </p>
            </div>

            <div class="ai-tags__actions">
              <button
                type="button"
                class="ai-tags__action"
                :disabled="isSuggestionBusy()"
                :aria-label="`Принять тег «${suggestion.tag_title}»`"
                :title="`Принять тег «${suggestion.tag_title}»`"
                @click="acceptSuggestion(suggestion)"
              >
                <q-icon name="check" size="20px" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="ai-tags__action"
                :disabled="isSuggestionBusy()"
                :aria-label="`Отклонить тег «${suggestion.tag_title}»`"
                :title="`Отклонить тег «${suggestion.tag_title}»`"
                @click="rejectSuggestion(suggestion)"
              >
                <q-icon name="close" size="20px" aria-hidden="true" />
              </button>
            </div>
          </li>
        </ul>

        <div class="ai-tags__footer">
          <button
            type="button"
            class="btn-ghost ai-tags__accept-all"
            :disabled="actionInProgress || requesting || pollingActive"
            @click="acceptAll"
          >
            {{
              acceptingAll
                ? 'Принимаем…'
                : `Принять все (${pendingSuggestions.length})`
            }}
          </button>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.ai-tags {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 16px;
  color: var(--text);
  background: var(--surface-strong);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.ai-tags__title {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 0;
  color: var(--text-strong);
  font-family: var(--font-body);
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ai-tags__title :deep(.q-icon) {
  color: var(--accent);
}

.ai-tags__hint {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.ai-tags__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-top: 12px;
}

.ai-tags__request:disabled {
  cursor: not-allowed;
  opacity: 0.65;
  transform: none;
  box-shadow: none;
}

.ai-tags__status {
  min-height: 1.3em;
  margin: 10px 0 0;
  color: var(--text-muted);
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}

.ai-tags__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.ai-tags__item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 10px 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.ai-tags__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ai-tags__chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.ai-tags__tag {
  max-width: 100%;
  overflow-wrap: anywhere;
  font-size: 0.8rem;
}

.ai-tags__confidence {
  color: var(--text-strong);
  font-size: 0.8rem;
  font-weight: 800;
}

.ai-tags__reason {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.82rem;
  overflow-wrap: anywhere;
}

.ai-tags__actions {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
}

.ai-tags__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  color: var(--text-strong);
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-pill);
  transition:
    background var(--transition-base),
    border-color var(--transition-base);
}

.ai-tags__action:hover:not(:disabled) {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.ai-tags__action:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.ai-tags__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.ai-tags__accept-all:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

@media (max-width: 600px) {
  .ai-tags__item {
    flex-direction: column;
    align-items: stretch;
  }

  .ai-tags__actions {
    align-self: flex-end;
  }

  .ai-tags__footer {
    justify-content: stretch;
  }

  .ai-tags__accept-all {
    width: 100%;
  }
}
</style>
