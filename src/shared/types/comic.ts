import type { User } from './user';

export interface Comic {
  id: number;
  title: string;
  description: string;
  year: number;
  type: string;
  cover_image: string;
  rating: number;
  ratings_count: number;
  views_count: number;
  comments_count: number;
  chapters_count: number;
  has_chapters: boolean;
  rating_stars: RatingStars;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: User | null;
  status: 'draft' | 'published';
  is_featured: boolean;
  tags: Array<Tag>;
  first_chapter: ChapterRef | null;
  last_chapter: ChapterRef | null;
  my_rate?: number | null;
}

export interface Tag {
  id: number;
  title: string;
  description?: string;
  usage_count?: number;
}

export interface RatingStars {
  full: number;
  half: boolean;
  empty: number;
}

export interface ChapterRef {
  id: number;
  chapter_number: number;
  title: string;
}

export interface ComicRef {
  id: number;
  title: string;
  cover_image: string;
  status: 'draft' | 'published';
}

export interface Chapter {
  id: number;
  comic_id: number;
  title: string;
  chapter_number: number;
  chapter_decimal: number | null;
  full_chapter_number: number;
  pages_count: number;
  pages_status: 'pending' | 'processing' | 'ready' | 'failed';
  pages_error?: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  next_chapter: ChapterRef | null;
  previous_chapter: ChapterRef | null;
  reading_progress?: ReadingProgress | null;
}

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

export interface Page {
  id: number;
  chapter_id: number;
  page_number: number;
  image_url: string;
  width: number | null;
  height: number | null;
  format: string;
  file_size: number | null;
}
