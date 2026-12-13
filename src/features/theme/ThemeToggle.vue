<script setup lang="ts">
import { computed, ref } from 'vue';
import { useThemeStore, type ThemeMode } from './themeStore';

const theme = useThemeStore();
const menuOpen = ref(false);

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
  <q-btn
    flat
    round
    dense
    class="theme-toggle"
    :icon="icon"
    :aria-label="`Тема: ${currentLabel}`"
    aria-haspopup="menu"
    :aria-expanded="menuOpen"
  >
    <q-menu v-model="menuOpen" anchor="bottom right" self="top right">
      <q-list
        class="theme-toggle__menu"
        dense
        role="menu"
        aria-label="Выбор темы"
      >
        <q-item-label header aria-hidden="true">Оформление</q-item-label>
        <q-item
          v-for="option in options"
          :key="option.value"
          clickable
          v-close-popup
          role="menuitemradio"
          :aria-checked="theme.mode === option.value"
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
    </q-menu>
  </q-btn>
</template>

<style scoped>
.theme-toggle {
  color: var(--text-strong);
}

/* Ровное круглое кольцо фокуса: без смещения, как у соседних иконок-кнопок. */
.theme-toggle:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 1px;
  border-radius: 50%;
}

.theme-toggle__menu {
  min-width: 210px;
  background: var(--surface-strong);
  color: var(--text);
}
</style>
