<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'src/features/auth/store';
import { useCommentsStore } from 'src/features/comments/store';
import type { Comment } from 'src/shared/types/comment';
import CommentItem from 'src/features/comments/components/CommentItem.vue';

const props = defineProps<{
  comicId: number | string;
  published: boolean;
}>();

const $q = useQuasar();
const authStore = useAuthStore();
const commentsStore = useCommentsStore();

const text = ref('');
const replyText = ref('');
const replyTo = ref<Comment | null>(null);
const submitting = ref(false);
const expanded = ref<Set<number>>(new Set());

const currentUserId = computed(() => authStore.user?.id ?? null);
const isAdmin = computed(() => authStore.user?.role === 'admin');

async function load(page = 1) {
  if (!props.published) {
    return;
  }
  await commentsStore.loadComments(props.comicId, page);
}

function openReply(comment: Comment) {
  replyTo.value = comment;
  replyText.value = '';
}

function cancelReply() {
  replyTo.value = null;
  replyText.value = '';
}

async function submitRoot() {
  if (!text.value.trim()) {
    return;
  }
  submitting.value = true;
  const result = await commentsStore.addComment(props.comicId, {
    text: text.value.trim(),
  });
  submitting.value = false;
  if (result.success) {
    text.value = '';
    $q.notify({ message: 'Комментарий добавлен', color: 'green' });
  } else {
    $q.notify({
      message: commentsStore.errorMessage,
      color: 'negative',
    });
  }
}

async function submitReply() {
  if (!replyTo.value || !replyText.value.trim()) {
    return;
  }
  submitting.value = true;
  const result = await commentsStore.addComment(props.comicId, {
    text: replyText.value.trim(),
    parent_id: replyTo.value.id,
  });
  submitting.value = false;
  if (result.success) {
    expanded.value.add(replyTo.value.id);
    replyTo.value = null;
    replyText.value = '';
    $q.notify({ message: 'Ответ добавлен', color: 'green' });
  } else {
    $q.notify({
      message: commentsStore.errorMessage,
      color: 'negative',
    });
  }
}

async function toggleReplies(comment: Comment) {
  if (expanded.value.has(comment.id)) {
    expanded.value.delete(comment.id);
    return;
  }
  expanded.value.add(comment.id);
  if (!commentsStore.replies[comment.id]) {
    await commentsStore.loadReplies(props.comicId, comment.id);
  }
}

async function updateComment(comment: Comment, newText: string) {
  const result = await commentsStore.editComment(
    props.comicId,
    comment.id,
    newText,
  );
  if (result.success) {
    $q.notify({ message: 'Комментарий обновлён', color: 'green' });
  } else {
    $q.notify({
      message: commentsStore.errorMessage,
      color: 'negative',
    });
  }
}

function deleteComment(comment: Comment) {
  $q.dialog({
    title: 'Удалить комментарий?',
    message: 'Комментарий и его ответы будут скрыты.',
    ok: { label: 'Удалить', color: 'negative' },
    cancel: { label: 'Отмена', flat: true },
    persistent: true,
  }).onOk(() => {
    void (async () => {
    const result = await commentsStore.deleteComment(
      props.comicId,
      comment.id,
    );
    if (result.success) {
      $q.notify({ message: 'Комментарий удалён', color: 'green' });
    } else {
      $q.notify({
        message: commentsStore.errorMessage,
        color: 'negative',
      });
    }
    })();
  });
}

watch(
  () => [props.comicId, props.published],
  () => {
    expanded.value = new Set();
    replyTo.value = null;
    void load(1);
  },
);

onMounted(() => {
  void load();
});
</script>

<template>
  <div class="comments">
    <q-banner v-if="!props.published" class="bg-dark text-white">
      Комментарии доступны только к опубликованным комиксам.
    </q-banner>

    <template v-else>
      <q-banner
        v-if="commentsStore.errorMessage"
        class="bg-negative text-white q-mb-sm"
      >
        {{ commentsStore.errorMessage }}
      </q-banner>

      <div v-if="authStore.isAuthenticated" class="comments__form">
        <q-input
          v-model="text"
          outlined
          type="textarea"
          autogrow
          maxlength="1000"
          counter
          label="Оставить комментарий"
          @keyup.ctrl.enter="submitRoot"
        />
        <div class="row justify-end q-mt-sm">
          <q-btn
            color="primary"
            label="Отправить"
            :loading="submitting"
            :disable="!text.trim()"
            @click="submitRoot"
          />
        </div>
      </div>
      <div v-else class="comments__login">
        <router-link :to="{ name: 'auth' }">Войдите</router-link>,
        чтобы оставить комментарий.
      </div>

      <div v-if="replyTo" class="comments__reply-form">
        <div class="text-caption q-mb-xs">
          Ответ на комментарий «{{ replyTo.user?.name }}»
        </div>
        <q-input
          v-model="replyText"
          outlined
          dense
          type="textarea"
          autogrow
          maxlength="1000"
          placeholder="Текст ответа"
        />
        <div class="row justify-end q-gutter-sm q-mt-sm">
          <q-btn flat dense label="Отмена" @click="cancelReply" />
          <q-btn
            color="primary"
            dense
            label="Ответить"
            :loading="submitting"
            @click="submitReply"
          />
        </div>
      </div>

      <q-skeleton v-if="commentsStore.loading" type="rect" height="80px" />

      <template v-else>
        <CommentItem
          v-for="comment in commentsStore.comments"
          :key="comment.id"
          :comment="comment"
          :current-user-id="currentUserId"
          :is-admin="isAdmin"
          @reply="openReply"
          @update="updateComment"
          @delete="deleteComment"
          @toggle-replies="toggleReplies"
        />

        <div
          v-for="comment in commentsStore.comments"
          v-show="expanded.has(comment.id)"
          :key="`replies-${comment.id}`"
          class="comments__replies"
        >
          <CommentItem
            v-for="reply in commentsStore.replies[comment.id] || []"
            :key="reply.id"
            :comment="reply"
            :current-user-id="currentUserId"
            :is-admin="isAdmin"
            is-reply
            @update="updateComment"
            @delete="deleteComment"
          />
        </div>

        <div
          v-if="!commentsStore.comments.length"
          class="muted q-pa-md text-center"
        >
          Комментариев пока нет — будьте первым.
        </div>
      </template>

      <q-pagination
        v-if="commentsStore.pagesCount > 1"
        v-model="commentsStore.currentPage"
        :max="commentsStore.pagesCount"
        class="q-mt-md"
        color="primary"
        @update:model-value="load"
      />
    </template>
  </div>
</template>

<style scoped>
.comments {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.comments__form,
.comments__reply-form {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--surface-strong) 55%, transparent);
}

.comments__login {
  color: var(--text-muted);
}

.comments__replies {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
