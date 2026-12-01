<script setup lang="ts">
import { ref } from 'vue';
import type { Comment } from 'src/shared/types/comment';

const props = withDefaults(
  defineProps<{
    comment: Comment;
    currentUserId?: number | null;
    isAdmin?: boolean;
    isReply?: boolean;
    busy?: boolean;
  }>(),
  {
    currentUserId: null,
    isAdmin: false,
    isReply: false,
    busy: false,
  },
);

const emit = defineEmits<{
  reply: [comment: Comment];
  update: [comment: Comment, text: string];
  delete: [comment: Comment];
  toggleReplies: [comment: Comment];
}>();

const editing = ref(false);
const draft = ref(props.comment.text);

const canEdit = () =>
  props.currentUserId != null && props.comment.user?.id === props.currentUserId;
const canDelete = () =>
  canEdit() || (props.isAdmin && props.currentUserId != null);

function startEdit() {
  draft.value = props.comment.text;
  editing.value = true;
}

function saveEdit() {
  const text = draft.value.trim();
  if (!text) {
    return;
  }
  editing.value = false;
  emit('update', props.comment, text);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}
</script>

<template>
  <q-card flat class="comment" :class="{ 'comment--reply': isReply }">
    <q-card-section class="q-pb-none">
      <div class="row items-center q-gutter-sm">
        <q-avatar size="28px">
          <img :src="comment.user?.avatar || ''" alt="" />
        </q-avatar>
        <span class="text-subtitle2">{{ comment.user?.name || 'Пользователь' }}</span>
        <span class="text-caption muted">{{ formatDate(comment.created_at) }}</span>
      </div>
    </q-card-section>

    <q-card-section class="q-py-sm">
      <template v-if="editing">
        <q-input
          v-model="draft"
          outlined
          dense
          type="textarea"
          autogrow
          maxlength="1000"
        />
        <div class="row justify-end q-gutter-sm q-mt-sm">
          <q-btn flat dense label="Отмена" @click="editing = false" />
          <q-btn
            flat
            dense
            color="primary"
            label="Сохранить"
            :loading="busy"
            @click="saveEdit"
          />
        </div>
      </template>
      <p v-else class="comment__text">{{ comment.text }}</p>
    </q-card-section>

    <q-card-actions class="q-pt-none q-pl-md">
      <q-btn
        v-if="!isReply"
        flat
        dense
        size="sm"
        :label="`Ответы (${comment.replies_count})`"
        @click="emit('toggleReplies', comment)"
      />
      <q-space />
      <q-btn
        v-if="currentUserId && !isReply"
        flat
        dense
        size="sm"
        label="Ответить"
        @click="emit('reply', comment)"
      />
      <q-btn
        v-if="canEdit()"
        flat
        dense
        size="sm"
        label="Изменить"
        @click="startEdit"
      />
      <q-btn
        v-if="canDelete()"
        flat
        dense
        size="sm"
        color="negative"
        label="Удалить"
        @click="emit('delete', comment)"
      />
    </q-card-actions>
  </q-card>
</template>

<style scoped>
.comment {
  color: var(--text);
  background: color-mix(in srgb, var(--surface-strong) 60%, transparent);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.comment--reply {
  margin-left: 40px;
  background: var(--accent-soft);
}

.comment__text {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
