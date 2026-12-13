/**
 * Общее хранилище сессии: access- и refresh-токены лежат раздельно,
 * а изменения рассылаются подписчикам (auth-стор, boot-файл с редиректом).
 *
 * Модуль не импортирует Pinia, axios или vue-router — его можно использовать
 * из интерсепторов без циклических зависимостей.
 */

/** Ключ access-токена оставлен прежним: его читает route-guard и старый код. */
export const ACCESS_TOKEN_KEY = 'authToken';

/** Refresh-токен никогда не должен лежать в ключе access-токена. */
export const REFRESH_TOKEN_KEY = 'authRefreshToken';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Причина очистки: выход по кнопке или истёкшая/отозванная сессия. */
export type AuthSessionClearReason = 'logout' | 'expired';

export type AuthSessionEvent =
  | { type: 'updated'; tokens: AuthTokens }
  | { type: 'cleared'; reason: AuthSessionClearReason };

type AuthSessionListener = (event: AuthSessionEvent) => void;

const listeners = new Set<AuthSessionListener>();

/**
 * Запасной вариант для приватного режима, где localStorage бросает исключение.
 * Пока storage доступен, источником истины остаётся он (важно для смены
 * сессии в другой вкладке).
 */
let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

function readStoredToken(key: string): {
  storageAvailable: boolean;
  value: string | null;
} {
  try {
    return { storageAvailable: true, value: localStorage.getItem(key) };
  } catch {
    return { storageAvailable: false, value: null };
  }
}

function writeStoredToken(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // localStorage недоступен — сессия продолжит жить в памяти до перезагрузки.
  }
}

function emitSessionEvent(event: AuthSessionEvent): void {
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // Подписчик не должен ломать сохранение/очистку сессии.
    }
  });
}

export function getAccessToken(): string | null {
  const stored = readStoredToken(ACCESS_TOKEN_KEY);
  return stored.storageAvailable ? stored.value : memoryAccessToken;
}

export function getRefreshToken(): string | null {
  const stored = readStoredToken(REFRESH_TOKEN_KEY);
  return stored.storageAvailable ? stored.value : memoryRefreshToken;
}

/** Есть ли что восстанавливать: access мог истечь, но refresh ещё жив. */
export function hasAuthSession(): boolean {
  return Boolean(getAccessToken() || getRefreshToken());
}

/** Сохраняет оба токена и будит подписчиков (вход, регистрация, refresh). */
export function saveAuthTokens(accessToken: string, refreshToken: string): void {
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;
  writeStoredToken(ACCESS_TOKEN_KEY, accessToken);
  writeStoredToken(REFRESH_TOKEN_KEY, refreshToken);
  emitSessionEvent({
    type: 'updated',
    tokens: { accessToken, refreshToken },
  });
}

/**
 * Удаляет оба токена. `expired` означает, что сессию надо завершить
 * принудительно: boot-файл по этому событию уводит на `/auth`.
 */
export function clearAuthTokens(
  reason: AuthSessionClearReason = 'logout',
): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  writeStoredToken(ACCESS_TOKEN_KEY, null);
  writeStoredToken(REFRESH_TOKEN_KEY, null);
  emitSessionEvent({ type: 'cleared', reason });
}

export function onAuthSessionChange(
  listener: AuthSessionListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
