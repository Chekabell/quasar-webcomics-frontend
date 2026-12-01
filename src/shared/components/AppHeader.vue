<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/features/auth/store';
import ThemeToggle from 'src/features/theme/ThemeToggle.vue';
import GlobalSearch from 'src/features/search/GlobalSearch.vue';

const router = useRouter();
const authStore = useAuthStore();

const isWriter = computed(
  () =>
    authStore.user?.role === 'writer' || authStore.user?.role === 'admin',
);

async function logout() {
  await authStore.logout();
  await router.push({ name: 'home' });
}
</script>

<template>
  <header class="app-header">
    <div class="content-width app-header__inner">
      <router-link :to="{ name: 'home' }" class="logo" aria-label="WebComics — на главную">
        <span class="logo__mark" aria-hidden="true">W</span>
        <span class="logo__text">WEB<span>COMICS</span></span>
      </router-link>

      <nav class="app-nav" aria-label="Основная навигация">
        <router-link :to="{ name: 'home' }" class="app-nav__link">Главная</router-link>
        <router-link :to="{ name: 'catalog' }" class="app-nav__link">Каталог</router-link>
        <router-link
          :to="{ name: 'catalog', query: { sort: 'popular' } }"
          class="app-nav__link"
        >
          Популярное
        </router-link>
        <router-link
          :to="{ name: 'catalog', query: { sort: 'newest' } }"
          class="app-nav__link"
        >
          Новинки
        </router-link>
      </nav>

      <GlobalSearch />

      <div class="app-header__actions">
        <ThemeToggle />

        <q-btn-dropdown
          v-if="authStore.user"
          flat
          dense
          no-caps
          class="profile-button"
        >
          <template #label>
            <span class="profile-button__inner">
              <q-avatar size="30px">
                <img :src="authStore.user.avatar || ''" alt="" />
              </q-avatar>
              <span class="profile-button__name">{{ authStore.user.name }}</span>
            </span>
          </template>

          <q-list class="profile-menu" dense>
            <q-item :to="{ name: 'user' }" clickable v-close-popup>
              <q-item-section avatar>
                <q-icon name="person" />
              </q-item-section>
              <q-item-section>Профиль</q-item-section>
            </q-item>
            <q-item
              v-if="isWriter"
              :to="{ name: 'adding-comics' }"
              clickable
              v-close-popup
            >
              <q-item-section avatar>
                <q-icon name="add_box" />
              </q-item-section>
              <q-item-section>Новый комикс</q-item-section>
            </q-item>
            <q-separator />
            <q-item clickable v-close-popup @click="logout">
              <q-item-section avatar>
                <q-icon name="logout" />
              </q-item-section>
              <q-item-section>Выйти</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>

        <template v-else>
          <q-btn
            flat
            dense
            no-caps
            label="Войти"
            class="header-auth"
            :to="{ name: 'auth' }"
          />
          <q-btn
            dense
            no-caps
            label="Регистрация"
            class="header-register btn-accent"
            :to="{ name: 'register' }"
          />
        </template>

        <q-btn
          class="mobile-menu-button"
          flat
          round
          dense
          icon="menu"
          aria-label="Открыть меню"
        >
          <q-menu class="mobile-menu">
            <q-list style="min-width: 220px">
              <q-item :to="{ name: 'home' }" clickable v-close-popup>
                <q-item-section>Главная</q-item-section>
              </q-item>
              <q-item :to="{ name: 'catalog' }" clickable v-close-popup>
                <q-item-section>Каталог</q-item-section>
              </q-item>
              <q-item
                :to="{ name: 'catalog', query: { sort: 'popular' } }"
                clickable
                v-close-popup
              >
                <q-item-section>Популярное</q-item-section>
              </q-item>
              <q-separator />
              <q-item
                v-if="authStore.user"
                :to="{ name: 'user' }"
                clickable
                v-close-popup
              >
                <q-item-section>Профиль</q-item-section>
              </q-item>
              <q-item
                v-if="isWriter"
                :to="{ name: 'adding-comics' }"
                clickable
                v-close-popup
              >
                <q-item-section>Новый комикс</q-item-section>
              </q-item>
              <q-item
                v-if="authStore.user"
                clickable
                v-close-popup
                @click="logout"
              >
                <q-item-section>Выйти</q-item-section>
              </q-item>
              <q-item
                v-else
                :to="{ name: 'auth' }"
                clickable
                v-close-popup
              >
                <q-item-section>Войти</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  backdrop-filter: blur(20px) saturate(140%);
  -webkit-backdrop-filter: blur(20px) saturate(140%);
}

.app-header__inner {
  display: flex;
  align-items: center;
  gap: 18px;
  min-height: var(--header-height);
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  color: var(--text-strong);
  text-decoration: none;
}

.logo__mark {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 2px solid var(--text-strong);
  border-radius: 10px;
  background: var(--accent);
  color: var(--accent-contrast);
  font-family: var(--font-display);
  font-size: 1.8rem;
  line-height: 1;
  transform: rotate(-6deg);
  box-shadow: 3px 3px 0 var(--text-strong);
}

.logo__text {
  font-family: var(--font-display);
  font-size: 1.7rem;
  letter-spacing: 0.04em;
  line-height: 1;
}

.logo__text span {
  color: var(--accent);
}

.app-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

.app-nav__link {
  padding: 8px 11px;
  border-radius: var(--radius-pill);
  color: var(--text-muted);
  font-size: 0.86rem;
  font-weight: 800;
  text-decoration: none;
  transition:
    color var(--transition-base),
    background var(--transition-base);
}

.app-nav__link:hover {
  background: var(--accent-soft);
  color: var(--text-strong);
}

.app-nav__link.router-link-active {
  color: var(--accent);
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.profile-button {
  color: var(--text-strong);
}

.profile-button__inner {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.profile-button__name {
  max-width: 120px;
  overflow: hidden;
  font-size: 0.85rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-menu {
  min-width: 210px;
  background: var(--surface-strong);
  color: var(--text);
}

.header-auth {
  color: var(--text-strong);
}

.header-register {
  min-height: 38px;
  padding: 0 16px;
  box-shadow: 2px 2px 0 var(--text-strong);
}

.mobile-menu-button {
  display: none;
  color: var(--text-strong);
}

.mobile-menu {
  background: var(--surface-strong);
  color: var(--text);
}

@media (max-width: 1100px) {
  .app-nav {
    display: none;
  }

  .mobile-menu-button {
    display: inline-flex;
  }
}

@media (max-width: 900px), (pointer: coarse) {
  .app-header {
    background: var(--surface-solid);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

@media (max-width: 900px) {
  .app-header__inner {
    gap: 10px;
  }

  .logo__text {
    display: none;
  }

  .header-register,
  .profile-button__name {
    display: none;
  }
}

@media (max-width: 600px) {
  .header-auth {
    display: none;
  }
}
</style>
