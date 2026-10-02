export interface LocalizedString {
  ru?: string;
  uz?: string;
  en?: string;
}

export interface BookInSlide {
  id: number;
  title: LocalizedString | string;
  author: LocalizedString | string;
  cover_url?: string;
  cover_image_url?: string;
}

export interface HeroSlideBook {
  id: number;
  slide_id: number;
  book_id: number;
  position: number;
  book: BookInSlide;
}

export interface HeroSlide {
  id: number;
  category_key: string;
  badge_uz: string;
  badge_ru: string;
  badge_en: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  bg_image_url: string;
  order_index: number;
  books: HeroSlideBook[];
}

export interface CreateHeroSlidePayload {
  category_key: string;
  badge_uz: string;
  badge_ru: string;
  badge_en: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  bg_image_url: string;
  order_index: number;
  book_ids: number[];
}