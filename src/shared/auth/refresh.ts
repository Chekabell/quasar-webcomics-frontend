import axios from 'axios';
import type { AuthResponse } from 'src/shared/types/authorize';
import {
  getAccessToken,
  getRefreshToken,
  saveAuthTokens,
  type AuthTokens,
} from 'src/shared/auth/session';

const DEFAULT_API_URL = '/api';
const REFRESH_TIMEOUT_MS = 15_000;

let refreshPromise: Promise<AuthTokens> | null = null;

function refreshEndpoint(): string {
  const baseUrl = import.meta.env.VITE_API_URL || DEFAULT_API_URL;
  return `${baseUrl.replace(/\/+$/, '')}/auth/refresh`;
}

/**
 * Обмен refresh-токена на новую пару. Специально используется «голый» axios,
 * а не общий `api`: иначе 401 от самого refresh снова попал бы в интерсептор.
 */
async function requestRefresh(): Promise<AuthTokens> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error('Нет refresh-токена');
  }

  const { data } = await axios.post<AuthResponse>(
    refreshEndpoint(),
    { refresh_token: refreshToken },
    { timeout: REFRESH_TIMEOUT_MS },
  );

  // Пока запрос летел, пользователь мог выйти или войти заново. В этом случае
  // нельзя перезаписывать более свежую сессию старым ответом refresh.
  const currentRefreshToken = getRefreshToken();
  if (currentRefreshToken !== refreshToken) {
    const currentAccessToken = getAccessToken();
    if (currentAccessToken && currentRefreshToken) {
      return {
        accessToken: currentAccessToken,
        refreshToken: currentRefreshToken,
      };
    }
    throw new Error('Сессия завершена во время обновления токена');
  }

  saveAuthTokens(data.access_token, data.refresh_token);
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
  };
}

/**
 * Single-flight refresh: сколько бы запросов одновременно ни получили 401,
 * POST /auth/refresh уйдёт один раз, остальные дождутся той же промис-пары.
 */
export function refreshSession(): Promise<AuthTokens> {
  if (!refreshPromise) {
    refreshPromise = requestRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
