import { ref } from 'vue';
import { defineStore } from 'pinia';

import type { Credentials, RegisterInput } from 'src/shared/types/authorize';
import type { ApiError } from 'src/shared/types/api';
import type { User } from 'src/shared/types/user';

import { authService } from 'src/features/auth/api';
import {
  usersService,
  type UpdatePasswordInput,
} from 'src/features/profile/api';

const TOKEN_KEY = 'authToken';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY));
  const user = ref<User | null>(null);
  const isAuthenticated = ref(Boolean(token.value));
  const errorMessage = ref('');

  function applySession(accessToken: string, currentUser: User) {
    token.value = accessToken;
    user.value = currentUser;
    isAuthenticated.value = true;
    localStorage.setItem(TOKEN_KEY, accessToken);
  }

  function clearAuth() {
    token.value = null;
    user.value = null;
    isAuthenticated.value = false;
    localStorage.removeItem(TOKEN_KEY);
  }

  async function login(credentials: Credentials) {
    errorMessage.value = '';
    try {
      const result = await authService.login(credentials);
      applySession(result.access_token, result.user);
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
      applySession(result.access_token, result.user);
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

  /** Восстанавливает сессию после перезагрузки страницы. */
  async function initialize() {
    if (!token.value) {
      isAuthenticated.value = false;
      return;
    }
    const result = await getUser();
    if (!result.success) {
      clearAuth();
    }
  }

  async function changePassword(input: UpdatePasswordInput) {
    errorMessage.value = '';
    try {
      await usersService.updatePassword(input);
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
    try {
      await authService.logout();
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
