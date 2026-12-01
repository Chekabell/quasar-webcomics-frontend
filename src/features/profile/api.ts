import { api } from 'src/boot/axios';
import type { User } from 'src/shared/types/user';

export interface UpdatePasswordInput {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

/** Профиль текущего пользователя и администрирование. */
export class UsersService {
  async updatePassword(input: UpdatePasswordInput): Promise<void> {
    await api.put('/me/password', input);
  }

  async uploadAvatar(file: Blob): Promise<User> {
    const formData = new FormData();
    formData.append('avatar', file);
    const { data } = await api.post<User>('/me/avatar', formData);
    return data;
  }

  async deleteAvatar(): Promise<User> {
    const { data } = await api.delete<User>('/me/avatar');
    return data;
  }
}

export const usersService = new UsersService();
