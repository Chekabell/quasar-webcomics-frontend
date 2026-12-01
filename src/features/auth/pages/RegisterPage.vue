<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';

const router = useRouter();
const authStore = useAuthStore();

const name = ref('');
const email = ref('');
const password = ref('');
const confirmation = ref('');
const busy = ref(false);

async function onSubmit() {
  busy.value = true;
  const result = await authStore.register({
    name: name.value,
    email: email.value,
    password: password.value,
    password_confirmation: confirmation.value,
  });
  busy.value = false;

  if (result.success) {
    await router.push({ name: 'home' });
  }
}
</script>

<template>
  <div class="register-page content-width">
    <section class="register-card glass-panel">
      <div class="register-card__body">
        <div class="eyebrow">Новый читатель</div>
        <h1 class="register-card__title">Создать аккаунт</h1>
        <p class="muted q-mb-md">
          Оценки, комментарии и прогресс чтения будут сохраняться.
        </p>

        <q-banner
          v-if="authStore.errorMessage"
          class="bg-negative text-white q-mb-md"
        >
          {{ authStore.errorMessage }}
        </q-banner>

        <q-form class="register-form" @submit.prevent="onSubmit">
          <q-input
            v-model="name"
            filled
            label="Имя"
            autocomplete="name"
            :rules="[(val) => !!val || 'Введите имя']"
          />
          <q-input
            v-model="email"
            filled
            type="email"
            label="Email"
            autocomplete="email"
            :rules="[(val) => !!val || 'Введите email']"
          />
          <q-input
            v-model="password"
            filled
            type="password"
            label="Пароль"
            autocomplete="new-password"
            :rules="[
              (val) => (val?.length ?? 0) >= 8 || 'Минимум 8 символов',
            ]"
          />
          <q-input
            v-model="confirmation"
            filled
            type="password"
            label="Повторите пароль"
            autocomplete="new-password"
            :rules="[(val) => val === password || 'Пароли не совпадают']"
          />

          <div class="register-form__actions">
            <q-btn
              type="submit"
              color="primary"
              no-caps
              label="Зарегистрироваться"
              :loading="busy"
              class="register-form__submit"
            />
            <router-link :to="{ name: 'auth' }" class="btn-ghost">
              Уже есть аккаунт
            </router-link>
          </div>
        </q-form>
      </div>

      <div class="register-card__aside" aria-hidden="true">
        <div class="register-card__word">JOIN</div>
        <div class="register-card__lines" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.register-page {
  display: flex;
  justify-content: center;
  padding: 30px 0 40px;
}

.register-card {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(200px, 0.8fr);
  width: min(880px, 100%);
  overflow: hidden;
}

.register-card__body {
  padding: 38px;
}

.register-card__title {
  margin: 6px 0 10px;
  font-size: clamp(2rem, 4vw, 3.2rem);
}

.register-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.register-form__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
}

.register-form__submit {
  min-height: 44px;
  padding-inline: 24px;
  border-radius: var(--radius-pill);
  font-weight: 800;
}

.register-card__aside {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(160deg, var(--accent), var(--accent-strong));
  color: var(--accent-contrast);
}

.register-card__word {
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 4.4rem);
  letter-spacing: 0.08em;
  transform: rotate(-10deg);
}

.register-card__lines {
  position: absolute;
  inset: -20%;
  background: repeating-linear-gradient(
    -35deg,
    transparent 0 24px,
    color-mix(in srgb, var(--accent-contrast) 25%, transparent) 24px 27px
  );
  opacity: 0.6;
}

@media (max-width: 760px) {
  .register-card {
    grid-template-columns: 1fr;
  }

  .register-card__aside {
    display: none;
  }

  .register-card__body {
    padding: 24px;
  }
}
</style>
