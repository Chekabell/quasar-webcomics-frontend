<script setup lang="ts">
import { computed } from 'vue';
import { useThemeStore, type ThemeMode } from './themeStore';

const theme = useThemeStore();

const icon = computed(() => {
  if (theme.mode === 'system') {
    return theme.isDark ? 'brightness_auto' : 'brightness_auto';
  }
  return theme.isDark ? 'dark_mode' : 'light_mode';
});

const options: Array<{ value: ThemeMode; label: string; icon: string }> = [
  { value: 'system', label: 'Как в системе', icon: 'brightness_auto' },
  { value: 'light', label: 'Светлая (бумага)', icon: 'light_mode' },
  { value: 'dark', label: 'Тёмная (тушь)', icon: 'dark_mode' },
];

const currentLabel = computed(
  () => options.find((option) => option.value === theme.mode)?.label ?? '',
);
</script>

<template>
  <q-btn-dropdown
    flat
    round
    dense
    no-icon-animation
    class="theme-toggle"
    :icon="icon"
    :aria-label="`Тема: ${currentLabel}`"
  >
    <q-list class="theme-toggle__menu" dense>
      <q-item-label header>Оформление</q-item-label>
      <q-item
        v-for="option in options"
        :key="option.value"
        clickable
        v-close-popup
        :active="theme.mode === option.value"
        @click="theme.setMode(option.value)"
      >
        <q-item-section avatar>
          <q-icon :name="option.icon" />
        </q-item-section>
        <q-item-section>{{ option.label }}</q-item-section>
        <q-item-section v-if="theme.mode === option.value" side>
          <q-icon name="check" />
        </q-item-section>
      </q-item>
    </q-list>
  </q-btn-dropdown>
</template>

<style scoped>
.theme-toggle {
  color: var(--text-strong);
}

.theme-toggle__menu {
  min-width: 210px;
  background: var(--surface-strong);
  color: var(--text);
}
</style>
