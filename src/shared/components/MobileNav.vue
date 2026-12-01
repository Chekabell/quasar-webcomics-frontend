<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from 'src/features/auth/store';

const authStore = useAuthStore();
const profileTarget = computed(() =>
  authStore.isAuthenticated ? { name: 'user' } : { name: 'auth' },
);
</script>

<template>
  <nav class="mobile-nav" aria-label="Мобильная навигация">
    <router-link :to="{ name: 'home' }" class="mobile-nav__item">
      <q-icon name="home" size="22px" />
      <span>Главная</span>
    </router-link>
    <router-link :to="{ name: 'catalog' }" class="mobile-nav__item">
      <q-icon name="auto_stories" size="22px" />
      <span>Каталог</span>
    </router-link>
    <router-link
      :to="{ name: 'catalog', query: { focus: 'search' } }"
      class="mobile-nav__item"
    >
      <q-icon name="search" size="22px" />
      <span>Поиск</span>
    </router-link>
    <router-link :to="profileTarget" class="mobile-nav__item">
      <q-icon
        :name="authStore.isAuthenticated ? 'person' : 'login'"
        size="22px"
      />
      <span>{{ authStore.isAuthenticated ? 'Профиль' : 'Войти' }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
.mobile-nav {
  position: fixed;
  right: 12px;
  bottom: 12px;
  left: 12px;
  z-index: 90;
  display: none;
  justify-content: space-around;
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
  border: 1px solid var(--border);
  border-radius: 22px;
  background: var(--surface-strong);
  box-shadow: var(--shadow);
  backdrop-filter: blur(18px);
}

.mobile-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 64px;
  padding: 6px 4px;
  border-radius: 14px;
  color: var(--text-muted);
  font-size: 0.68rem;
  font-weight: 800;
  text-decoration: none;
}

.mobile-nav__item.router-link-active {
  background: var(--accent-soft);
  color: var(--accent);
}

@media (max-width: 1100px) {
  .mobile-nav {
    display: flex;
  }
}
</style>
