import { ref } from 'vue';
import { defineStore } from 'pinia';

import type {
  AuthResponse,
  Credentials,
  RegisterInput,
} from 'src/shared/types/authorize';
import type { ApiError } from 'src/shared/types/api';
import type { User } from 'src/shared/types/user';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  hasAuthSession,
  onAuthSessionChange,
  saveAuthTokens,
  type AuthSessionClearReason,
} from 'src/shared/auth/session';

import { authService } from 'src/features/auth/api';
import {
  usersService,
  type UpdatePasswordInput,
} from 'src/features/profile/api';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(getAccessToken());
  const user = ref<User | null>(null);
  const isAuthenticated = ref(Boolean(token.value));
  const errorMessage = ref('');

  // Интерсептор обновляет токены в общем модуле; стор лишь зеркалит событие.
  // Так axios не зависит от Pinia, а шапка/страницы видят актуальную сессию.
  onAuthSessionChange((event) => {
    if (event.type === 'updated') {
      token.value = event.tokens.accessToken;
      isAuthenticated.value = true;
      return;
    }
    token.value = null;
    user.value = null;
    isAuthenticated.value = false;
  });

  function applySession(result: AuthResponse) {
    saveAuthTokens(result.access_token, result.refresh_token);
    token.value = result.access_token;
    user.value = result.user;
    isAuthenticated.value = true;
  }

  function clearAuth(reason: AuthSessionClearReason = 'logout') {
    token.value = null;
    user.value = null;
    isAuthenticated.value = false;
    clearAuthTokens(reason);
  }

  async function login(credentials: Credentials) {
    errorMessage.value = '';
    try {
      const result = await authService.login(credentials);
      applySession(result);
      return { success: true, data: result };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function register(input: RegisterInput) {
    errorMessage.value = '';
    try {
      const result = await authService.register(input);
      applySession(result);
      return { success: true, data: result };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function getUser() {
    errorMessage.value = '';
    try {
      const current = await authService.getUser();
      user.value = current;
      isAuthenticated.value = true;
      return { success: true, data: current };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  /**
   * Восстанавливает сессию после перезагрузки страницы. Если access истёк,
   * запрос /auth/me получит 401, интерсептор обновит токены и повторит его;
   * если refresh не удался, сессия уже очищена интерсептором — здесь только
   * добиваем локальное состояние.
   */
  async function initialize() {
    if (!hasAuthSession()) {
      token.value = null;
      user.value = null;
      isAuthenticated.value = false;
      return;
    }
    token.value = getAccessToken();
    const result = await getUser();
    if (!result.success) {
      clearAuth();
    }
  }

  async function changePassword(input: UpdatePasswordInput) {
    errorMessage.value = '';
    try {
      await usersService.updatePassword(input);
      // Бэкенд отозвал access- и refresh-токены — локально тоже не храним их.
      clearAuth();
      return { success: true };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function uploadAvatar(file: Blob) {
    errorMessage.value = '';
    try {
      user.value = await usersService.uploadAvatar(file);
      return { success: true, data: user.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  async function deleteAvatar() {
    errorMessage.value = '';
    try {
      user.value = await usersService.deleteAvatar();
      return { success: true, data: user.value };
    } catch (error) {
      errorMessage.value = (error as ApiError).userMessage;
      return { success: false, error };
    }
  }

  function forgetSession() {
    clearAuth();
  }

  async function logout() {
    const refreshToken = getRefreshToken();
    try {
      await authService.logout(refreshToken ?? undefined);
    } catch {
      // Даже если сервер недоступен, локальную сессию нужно сбросить.
    } finally {
      clearAuth();
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    errorMessage,
    login,
    register,
    getUser,
    initialize,
    changePassword,
    uploadAvatar,
    deleteAvatar,
    forgetSession,
    logout,
  };
});
