import type { ChapterRef, ComicRef } from './comic';

export interface ReadingProgress {
  id: number;
  comic_id: number;
  chapter_id: number;
  current_page: number;
  read_percentage: number;
  is_completed: boolean;
  last_read_at: string;
  updated_at: string;
}

export interface ReadingProgressInput {
  current_page: number;
  read_percentage: number;
  is_completed: boolean;
}

export interface ReadingProgressItem extends ReadingProgress {
  comic: ComicRef;
  chapter: ChapterRef;
}
