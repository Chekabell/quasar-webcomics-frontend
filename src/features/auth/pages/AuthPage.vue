<script setup lang="ts">
import { useAuthStore } from 'src/features/auth/store';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();

const password = ref('');
const email = ref('');

const onSubmit = async () => {
  const result = await authStore.login({
    email: email.value,
    password: password.value,
  });

  if (result.success) {
    const redirect =
      typeof route.query.redirect === 'string' ? route.query.redirect : '/';
    await router.push(redirect);
  }
};

const onReset = () => {
  email.value = '';
  password.value = '';
};
</script>

<template>
  <div class="auth-page content-width">
    <section class="auth-card glass-panel">
      <div class="auth-card__aside" aria-hidden="true">
        <div class="auth-card__stamp">IN</div>
        <div class="auth-card__quote">
          Истории начинаются
          <span>с одной страницы.</span>
        </div>
        <div class="auth-card__halftone" />
      </div>

      <div class="auth-card__body">
        <template v-if="authStore.isAuthenticated">
          <div class="eyebrow">Вы в системе</div>
          <h1 class="auth-card__title">
            Здравствуйте,
            {{ authStore.user?.name }}
          </h1>
          <p class="muted">Можно вернуться к чтению или открыть профиль.</p>
          <div class="row q-gutter-sm q-mt-md">
            <router-link :to="{ name: 'home' }" class="btn-accent">
              На главную
            </router-link>
            <router-link :to="{ name: 'user' }" class="btn-ghost">
              Профиль
            </router-link>
          </div>
        </template>

        <template v-else>
          <div class="eyebrow">С возвращением</div>
          <h1 class="auth-card__title">Вход в систему</h1>
          <p class="muted q-mb-md">
            Войдите, чтобы оценивать, комментировать и сохранять прогресс.
          </p>

          <q-banner
            v-if="authStore.errorMessage"
            class="bg-negative text-white q-mb-md"
          >
            {{ authStore.errorMessage }}
          </q-banner>

          <q-form class="auth-form" @submit="onSubmit" @reset="onReset">
            <q-input
              v-model="email"
              filled
              type="email"
              label="Ваша почта"
              autocomplete="email"
              :rules="[(val) => !!val || 'Введите email']"
            />

            <q-input
              v-model="password"
              filled
              type="password"
              label="Ваш пароль"
              autocomplete="current-password"
              :rules="[(val) => !!val || 'Введите пароль']"
            />

            <div class="auth-form__actions">
              <q-btn
                label="Войти"
                type="submit"
                color="primary"
                no-caps
                class="auth-form__submit"
              />
              <q-btn
                label="Сброс"
                type="reset"
                color="primary"
                flat
                no-caps
              />
            </div>
          </q-form>

          <p class="auth-card__switch">
            Нет аккаунта?
            <router-link :to="{ name: 'register' }">
              Зарегистрироваться
            </router-link>
          </p>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  padding: 30px 0 40px;
}

.auth-card {
  display: grid;
  grid-template-columns: minmax(240px, 0.8fr) minmax(0, 1.2fr);
  width: min(900px, 100%);
  overflow: hidden;
}

.auth-card__aside {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 18px;
  padding: 30px;
  overflow: hidden;
  background:
    radial-gradient(circle at 20% 20%, var(--accent-soft), transparent 60%),
    linear-gradient(150deg, var(--accent), var(--accent-strong));
  color: var(--accent-contrast);
}

.auth-card__stamp {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border: 3px solid currentcolor;
  border-radius: 50%;
  font-family: var(--font-display);
  font-size: 3rem;
  transform: rotate(-9deg);
}

.auth-card__quote {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.4vw, 3rem);
  line-height: 1.02;
}

.auth-card__quote span {
  display: block;
  opacity: 0.72;
}

.auth-card__halftone {
  position: absolute;
  top: -30px;
  right: -30px;
  width: 220px;
  height: 220px;
  background-image: radial-gradient(currentcolor 1.4px, transparent 1.5px);
  background-size: 12px 12px;
  opacity: 0.35;
}

.auth-card__body {
  padding: 38px;
}

.auth-card__title {
  margin: 6px 0 10px;
  font-size: clamp(2rem, 4vw, 3.2rem);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.auth-form__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.auth-form__submit {
  min-height: 44px;
  padding-inline: 26px;
  border-radius: var(--radius-pill);
  font-weight: 800;
}

.auth-card__switch {
  margin: 20px 0 0;
  color: var(--text-muted);
  font-size: 0.86rem;
}

@media (max-width: 760px) {
  .auth-card {
    grid-template-columns: 1fr;
  }

  .auth-card__aside {
    display: none;
  }

  .auth-card__body {
    padding: 24px;
  }
}
</style>
