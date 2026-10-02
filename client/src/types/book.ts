import { LocalizedString } from './admin';

export interface Book {
  id: number;
  category_id: number;
  title: LocalizedString;
  author: LocalizedString;
  description?: LocalizedString;
  cover_url?: string;
  file_url: string;
  page_count: number;
  language: string;
  category?: {
    id: number;
    name: LocalizedString;
    slug?: string;
  };
}