<script setup lang="ts">
import { onMounted } from 'vue';
import { useAuthStore } from 'src/features/auth/store';
import { useThemeStore } from 'src/features/theme/themeStore';
import ComicBackdrop from 'src/shared/components/ComicBackdrop.vue';
import AppHeader from 'src/shared/components/AppHeader.vue';
import AppFooter from 'src/shared/components/AppFooter.vue';
import MobileNav from 'src/shared/components/MobileNav.vue';

const authStore = useAuthStore();
const theme = useThemeStore();

onMounted(() => {
  theme.initialize();
  void authStore.initialize();
});
</script>

<template>
  <div class="app-shell">
    <ComicBackdrop />

    <a class="skip-link" href="#main-content">Перейти к содержимому</a>

    <AppHeader />

    <main id="main-content" class="app-main" tabindex="-1">
      <router-view />
    </main>

    <AppFooter />
    <MobileNav />
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-main {
  position: relative;
  z-index: 1;
  flex: 1;
  padding-top: 24px;
  outline: none;
}

@media (max-width: 1100px) {
  .app-main {
    padding-bottom: 96px;
  }
}

@media (max-width: 600px) {
  .app-main {
    padding-top: 14px;
  }
}
</style>
