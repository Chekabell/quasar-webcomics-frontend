import { defineBoot } from '#q-app/wrappers';
import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { ApiError, ErrorResponse } from 'src/shared/types/api';
import { refreshSession } from 'src/shared/auth/refresh';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  hasAuthSession,
  onAuthSessionChange,
  type AuthTokens,
} from 'src/shared/auth/session';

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

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  /** Запрос уже повторяли после refresh — второй раз не зацикливаемся. */
  _retry?: boolean;
}

/**
 * На этих маршрутах 401 — не «истёк access», а результат самой операции
 * (неверный пароль, протухший refresh), поэтому refresh не запускаем.
 */
const AUTH_REFRESH_EXCLUDED = /\/auth\/(?:login|register|refresh)(?:$|[?#/])/;

function isRefreshExcluded(url: string | undefined): boolean {
  return AUTH_REFRESH_EXCLUDED.test(url ?? '');
}

function toApiError(error: unknown): ApiError {
  const response = (
    error as {
      response?: {
        data?: unknown;
        status?: number;
      };
    }
  ).response;
  const body = response?.data as
    | (Partial<ErrorResponse> & { message?: string })
    | undefined;
  let userMessage = '';

  if (body?.error?.message) {
    userMessage = body.error.message;
  } else if (body?.message) {
    userMessage = body.message;
  } else if (response) {
    userMessage = `Ошибка сервера (${response.status})`;
  } else if ((error as { request?: unknown }).request) {
    userMessage = 'Сервер недоступен — проверьте соединение';
  } else {
    userMessage = 'Неизвестная ошибка';
  }

  const enhanced = error as ApiError;
  enhanced.userMessage = userMessage;
  if (response?.status !== undefined) {
    enhanced.status = response.status;
  }
  if (body?.error?.fields) {
    enhanced.fields = body.error.fields;
  }
  return enhanced;
}

function sentAuthorization(config: RetryableRequestConfig): string | undefined {
  const value = config.headers.get('Authorization');
  return typeof value === 'string' ? value : undefined;
}

function setAuthorization(
  config: RetryableRequestConfig,
  accessToken: string,
): void {
  config.headers.set('Authorization', `Bearer ${accessToken}`);
}

/**
 * Refresh не помог — сессии больше нет. `expired` подхватывает boot-файл и
 * уводит на /auth; повторные вызовы уже ничего не эмитят (токенов нет).
 */
function expireSession(): void {
  if (hasAuthSession()) {
    clearAuthTokens('expired');
  }
}

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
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
  async (error: unknown) => {
    const enhanced = toApiError(error);
    const config = (error as { config?: RetryableRequestConfig }).config;

    if (
      !config ||
      enhanced.status !== 401 ||
      isRefreshExcluded(config.url)
    ) {
      return Promise.reject(enhanced);
    }

    if (config._retry) {
      expireSession();
      return Promise.reject(enhanced);
    }
    config._retry = true;

    // Пока этот запрос летел, другой 401 уже обновил токены: повторяем с
    // актуальным access, не запуская второй refresh.
    const currentAccessToken = getAccessToken();
    if (
      currentAccessToken &&
      sentAuthorization(config) !== `Bearer ${currentAccessToken}`
    ) {
      setAuthorization(config, currentAccessToken);
      return api.request(config);
    }

    if (!getRefreshToken()) {
      expireSession();
      return Promise.reject(enhanced);
    }

    try {
      const tokens: AuthTokens = await refreshSession();
      setAuthorization(config, tokens.accessToken);
      return await api.request(config);
    } catch {
      expireSession();
      return Promise.reject(enhanced);
    }
  },
);

export default defineBoot(({ app, router }) => {
  app.config.globalProperties.$axios = axios;
  app.config.globalProperties.$api = api;

  // Единственное место, где сессия превращается в навигацию: axios и стор
  // не знают про router, а boot-файл не тянет Pinia.
  onAuthSessionChange((event) => {
    if (event.type !== 'cleared' || event.reason !== 'expired') {
      return;
    }
    const currentRoute = router.currentRoute.value;
    if (currentRoute.name === 'auth') {
      return;
    }
    const redirect = currentRoute.fullPath;
    void router.replace({
      name: 'auth',
      query: redirect && redirect !== '/' ? { redirect } : {},
    });
  });
});

export { api };
