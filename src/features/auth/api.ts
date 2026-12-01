import { api } from 'src/boot/axios';
import type {
  AuthResponse,
  Credentials,
  RegisterInput,
} from 'src/shared/types/authorize';
import type { User } from 'src/shared/types/user';

/**
 * HTTP-клиент аутентификации. Наружу отдаёт только доменные данные,
 * без AxiosResponse — вызывающий код не зависит от транспорта.
 */
export class AuthService {
  async login(credentials: Credentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', credentials);
    return data;
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', input);
    return data;
  }

  async getUser(): Promise<User> {
    const { data } = await api.get<User>('/auth/me');
    return data;
  }

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  }
}

export const authService = new AuthService();
