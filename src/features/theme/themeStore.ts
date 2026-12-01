import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { Dark } from 'quasar';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'webcomics-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readStoredMode(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value;
    }
  } catch {
    // приватный режим браузера может запрещать localStorage
  }
  return 'system';
}

function prefersDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches;
}

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(readStoredMode());
  const systemDark = ref(prefersDark());
  const initialized = ref(false);

  const isDark = computed(() =>
    mode.value === 'system' ? systemDark.value : mode.value === 'dark',
  );

  function apply() {
    const dark = isDark.value;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    Dark.set(dark);
  }

  function setMode(next: ThemeMode) {
    mode.value = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // сохранение не критично
    }
    apply();
  }

  function toggle() {
    setMode(isDark.value ? 'light' : 'dark');
  }

  function initialize() {
    if (initialized.value) {
      return;
    }
    initialized.value = true;
    const media = window.matchMedia(DARK_QUERY);
    systemDark.value = media.matches;
    media.addEventListener('change', (event) => {
      systemDark.value = event.matches;
    });
    apply();
  }

  watch(isDark, apply);

  return {
    mode,
    isDark,
    initialized,
    initialize,
    setMode,
    toggle,
  };
});
