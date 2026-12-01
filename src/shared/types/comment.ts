import type { User } from './user';

export interface Comment {
  id: number;
  comic_id: number;
  parent_id: number | null;
  text: string;
  user: User | null;
  replies_count: number;
  created_at: string;
  updated_at: string;
}

export interface CommentInput {
  text: string;
  parent_id?: number | null;
}
