export interface User {
  id: number;
  name: string;
  avatar: string;
  email?: string;
  role?: 'reader' | 'writer' | 'admin';
  created_at?: string;
}
