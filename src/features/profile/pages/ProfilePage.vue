<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';
import ContinueReading from 'src/features/progress/components/ContinueReading.vue';

const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();

const avatarFile = ref<File | null>(null);
const avatarBusy = ref(false);

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const passwordBusy = ref(false);

const roleLabels: Record<string, string> = {
  reader: 'Читатель',
  writer: 'Писатель',
  admin: 'Администратор',
};

async function uploadAvatar() {
  if (!avatarFile.value) {
    return;
  }
  avatarBusy.value = true;
  const result = await authStore.uploadAvatar(avatarFile.value);
  avatarBusy.value = false;
  if (result.success) {
    avatarFile.value = null;
    $q.notify({ message: 'Аватар обновлён', color: 'green' });
  } else {
    $q.notify({ message: authStore.errorMessage, color: 'negative' });
  }
}

async function deleteAvatar() {
  const result = await authStore.deleteAvatar();
  if (result.success) {
    $q.notify({ message: 'Аватар удалён', color: 'green' });
  } else {
    $q.notify({ message: authStore.errorMessage, color: 'negative' });
  }
}

async function changePassword() {
  passwordBusy.value = true;
  const result = await authStore.changePassword({
    current_password: currentPassword.value,
    new_password: newPassword.value,
    new_password_confirmation: confirmPassword.value,
  });
  passwordBusy.value = false;

  if (!result.success) {
    $q.notify({ message: authStore.errorMessage, color: 'negative' });
    return;
  }

  $q.notify({
    message: 'Пароль изменён. Войдите заново.',
    color: 'green',
  });
  authStore.forgetSession();
  await router.push({ name: 'auth' });
}
</script>

<template>
  <div class="profile-page content-width">
    <section v-if="!authStore.isAuthenticated" class="profile-guest glass-panel">
      <h1>Профиль</h1>
      <p class="muted">Войдите, чтобы управлять аккаунтом и прогрессом чтения.</p>
      <router-link :to="{ name: 'auth' }" class="btn-accent">Войти</router-link>
    </section>

    <template v-else>
      <section class="profile-hero glass-panel">
        <div class="profile-hero__avatar">
          <img
            :src="authStore.user?.avatar || ''"
            :alt="`Аватар ${authStore.user?.name}`"
          />
        </div>

        <div class="profile-hero__info">
          <div class="eyebrow">Аккаунт</div>
          <h1 class="profile-hero__name">{{ authStore.user?.name }}</h1>
          <div class="profile-hero__meta">
            <span>{{ authStore.user?.email }}</span>
            <span class="chip">
              {{ roleLabels[authStore.user?.role ?? 'reader'] }}
            </span>
          </div>
        </div>

        <div class="profile-hero__avatar-actions">
          <q-file
            v-model="avatarFile"
            dense
            outlined
            accept="image/jpeg,image/png,image/webp"
            label="Новый аватар"
          />
          <div class="row q-gutter-xs">
            <q-btn
              color="primary"
              no-caps
              label="Загрузить"
              :disable="!avatarFile"
              :loading="avatarBusy"
              @click="uploadAvatar"
            />
            <q-btn
              flat
              no-caps
              color="negative"
              label="Удалить"
              @click="deleteAvatar"
            />
          </div>
        </div>
      </section>

      <div class="profile-grid">
        <section class="profile-card glass-panel" aria-labelledby="password-title">
          <div class="eyebrow">Безопасность</div>
          <h2 id="password-title" class="section-title">Смена пароля</h2>
          <p class="muted">
            После смены пароля все сессии завершаются.
          </p>

          <q-form class="profile-form" @submit.prevent="changePassword">
            <q-input
              v-model="currentPassword"
              outlined
              type="password"
              label="Текущий пароль"
              autocomplete="current-password"
              :rules="[(val) => !!val || 'Введите текущий пароль']"
            />
            <q-input
              v-model="newPassword"
              outlined
              type="password"
              label="Новый пароль"
              autocomplete="new-password"
              :rules="[
                (val) => (val?.length ?? 0) >= 8 || 'Минимум 8 символов',
              ]"
            />
            <q-input
              v-model="confirmPassword"
              outlined
              type="password"
              label="Повторите новый пароль"
              autocomplete="new-password"
              :rules="[(val) => val === newPassword || 'Пароли не совпадают']"
            />
            <q-btn
              type="submit"
              color="primary"
              no-caps
              label="Сменить пароль"
              :loading="passwordBusy"
            />
          </q-form>
        </section>

        <section class="profile-card glass-panel">
          <div class="eyebrow">История</div>
          <ContinueReading />
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-bottom: 30px;
}

.profile-guest {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 30px;
}

.profile-hero {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(220px, auto);
  align-items: center;
  gap: 22px;
  padding: 26px 30px;
}

.profile-hero__avatar img {
  width: 96px;
  height: 96px;
  object-fit: cover;
  border: 3px solid var(--text-strong);
  border-radius: 50%;
  box-shadow: 5px 5px 0 var(--accent);
}

.profile-hero__name {
  margin: 4px 0;
  font-size: clamp(2rem, 4vw, 3.2rem);
}

.profile-hero__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
}

.profile-hero__avatar-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 20px;
}

.profile-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px;
}

.profile-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 6px;
}

@media (max-width: 900px) {
  .profile-hero {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .profile-hero__avatar-actions {
    grid-column: 1 / -1;
  }

  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
