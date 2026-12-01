import { defineBoot } from '#q-app/wrappers';
import axios, { type AxiosInstance } from 'axios';
import type { ApiError, ErrorResponse } from 'src/shared/types/api';

declare module 'vue' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance;
    $api: AxiosInstance;
  }
}

// Be careful when using SSR for cross-request state pollution
// due to creating a Singleton instance here;
// If any client changes this (global) instance, it might be a
// good idea to move this instance creation inside of the
// "export default () => {}" function below (which runs individually
// for each client)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export default defineBoot(({ app }) => {
  app.config.globalProperties.$axios = axios;
  app.config.globalProperties.$api = api;
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) =>
    Promise.reject(error instanceof Error ? error : new Error(String(error))),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const body = error.response?.data as
      | (Partial<ErrorResponse> & { message?: string })
      | undefined;
    let userMessage = '';

    if (body?.error?.message) {
      userMessage = body.error.message;
    } else if (body?.message) {
      userMessage = body.message;
    } else if (error.response) {
      userMessage = `Ошибка сервера (${error.response.status})`;
    } else if (error.request) {
      userMessage = 'Сервер недоступен — проверьте соединение';
    } else {
      userMessage = 'Неизвестная ошибка';
    }

    const enhanced = error as ApiError;
    enhanced.userMessage = userMessage;
    enhanced.status = error.response?.status;
    if (body?.error?.fields) {
      enhanced.fields = body.error.fields;
    }

    return Promise.reject(enhanced);
  },
);

export { api };
