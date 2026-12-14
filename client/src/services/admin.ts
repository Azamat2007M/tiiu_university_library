import Cookies from 'js-cookie';
import { CreateHeroSlidePayload, HeroSlide, LocalizedString } from '../types/admin';
import { Book } from '../types/book';
import { Category } from '../types/category';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface GetBooksParams {
  search?: string;
  limit?: number;
  skip?: number;
  offset?: number;
  category_id?: number | string;
  language?: string;
  popular?: boolean;
  [key: string]: any;
}

export interface CreateAdminPayload {
  email: string;
  full_name?: string;
  password: string;
}

export interface UpdateAdminPayload {
  email?: string;
  full_name?: string;
  password?: string;
}

export interface AdminUser {
  id: number;
  email: string;
  full_name?: string;
  role: string;
  is_active: boolean;
}

async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = Cookies.get('access_token');

  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  headers.set('Content-Type', 'application/json');

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      typeof errorData.detail === 'string'
        ? errorData.detail
        : JSON.stringify(errorData.detail) || `API Error: ${response.status}`
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export interface CreateCategoryPayload {
  slug: string;
  name: {
    ru: string;
    uz: string;
    en: string;
  };
}

export interface BookPayload {
  title: string | LocalizedString;
  author: string | LocalizedString;
  category_id: number;
  page_count?: number | null;
  pages_count?: number | null;
  language?: string | null;
  cover_url?: string | null;
  file_url?: string | null;
  description?: string | LocalizedString | null;
  is_bestseller?: boolean;
}

export function getCurrentAdminId(): number | null {
  const token = Cookies.get('access_token');
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    return payload.sub ? Number(payload.sub) : null;
  } catch {
    return null;
  }
}

export interface AdminStats {
  total_books: number;
  total_categories: number;
  total_hero_slides: number;
  books_by_category: {
    category_id: number;
    name: LocalizedString;
    count: number;
  }[];
  books_by_language: {
    language: string;
    count: number;
  }[];
  online_now: number;
  daily_visits: {
    date: string;
    visitors: number;
  }[];
}

export interface PaginatedBooksResponse {
  items: Book[];
  total: number;
}

function buildBooksEndpoint(params?: GetBooksParams): string {
  const query = new URLSearchParams();

  if (params) {
    if (params.search && params.search.trim() !== '') {
      query.append('search', params.search.trim());
    }
    if (params.limit !== undefined && params.limit !== null) {
      query.append('limit', String(params.limit));
    }
    const skipValue = params.skip ?? params.offset;
    if (skipValue !== undefined && skipValue !== null) {
      query.append('skip', String(skipValue));
    }
    if (params.category_id !== undefined && params.category_id !== null && params.category_id !== 'all') {
      query.append('category_id', String(params.category_id));
    }
    if (params.language) {
      query.append('language', params.language);
    }
    if (params.popular) {
      query.append('popular', 'true');
    }
  }

  const queryString = query.toString();
  return `/books${queryString ? `?${queryString}` : ''}`;
}

export const adminApi = {
  getBooks: (params?: GetBooksParams): Promise<Book[]> => {
    return fetchWithAuth(buildBooksEndpoint(params));
  },

  getBooksPaginated: async (params?: GetBooksParams): Promise<PaginatedBooksResponse> => {
    const token = Cookies.get('access_token');
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Content-Type', 'application/json');

    const response = await fetch(`${BASE_URL}${buildBooksEndpoint(params)}`, { headers });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        typeof errorData.detail === 'string'
          ? errorData.detail
          : JSON.stringify(errorData.detail) || `API Error: ${response.status}`
      );
    }

    const data = await response.json();
    const items: Book[] = Array.isArray(data)
      ? data
      : data?.items || data?.books || [];
    const totalHeader = response.headers.get('X-Total-Count');
    const parsedTotal =
      totalHeader !== null
        ? Number(totalHeader)
        : typeof data?.total === 'number'
          ? data.total
          : items.length;

    return {
      items,
      total: Number.isFinite(parsedTotal) ? parsedTotal : items.length,
    };
  },

  createBook: (data: BookPayload): Promise<Book> => {
    const payload = {
      ...data,
      page_count: data.page_count ?? data.pages_count,
    };
    delete payload.pages_count;

    return fetchWithAuth('/books/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  uploadFile: async (file: File, folder: 'covers' | 'books' | 'slides' = 'books'): Promise<{ url: string }> => {
    const token = Cookies.get('access_token');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const isImage = folder === 'covers' || folder === 'slides' || file.type.startsWith('image/');
    const endpoint = isImage ? '/upload/image' : '/upload/file';

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Ошибка при загрузке файла');
    }

    return response.json();
  },

  updateBook: (id: number, data: Partial<BookPayload>): Promise<Book> => {
    const payload = { ...data };
    if (payload.pages_count !== undefined && payload.page_count === undefined) {
      payload.page_count = payload.pages_count;
    }
    delete payload.pages_count;

    return fetchWithAuth(`/books/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteBook: (id: number): Promise<void> =>
    fetchWithAuth(`/books/${id}`, {
      method: 'DELETE',
    }),

  getCategories: (): Promise<Category[]> => fetchWithAuth('/categories/'),

  createCategory: (data: CreateCategoryPayload): Promise<Category> =>
    fetchWithAuth('/categories/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateCategory: (id: number, data: Partial<CreateCategoryPayload>): Promise<Category> =>
    fetchWithAuth(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteCategory: (id: number): Promise<void> =>
    fetchWithAuth(`/categories/${id}`, {
      method: 'DELETE',
    }),

  getHeroSlides: (): Promise<HeroSlide[]> => fetchWithAuth('/hero-slides/'),

  createHeroSlide: (slideData: CreateHeroSlidePayload): Promise<HeroSlide> =>
    fetchWithAuth('/hero-slides/', {
      method: 'POST',
      body: JSON.stringify(slideData),
    }),

  updateHeroSlide: (id: string | number, slideData: Partial<CreateHeroSlidePayload>): Promise<HeroSlide> =>
    fetchWithAuth(`/hero-slides/${id}`, {
      method: 'PUT',
      body: JSON.stringify(slideData),
    }),

  deleteHeroSlide: (id: string | number): Promise<void> =>
    fetchWithAuth(`/hero-slides/${id}`, {
      method: 'DELETE',
    }),

  getAdmins: (): Promise<AdminUser[]> => fetchWithAuth('/users/'),

  createAdmin: (data: CreateAdminPayload): Promise<AdminUser> =>
    fetchWithAuth('/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateAdmin: (id: number, data: UpdateAdminPayload): Promise<AdminUser> =>
    fetchWithAuth(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteAdmin: (id: number): Promise<void> =>
    fetchWithAuth(`/users/${id}`, {
      method: 'DELETE',
    }),

  checkHealth: async (): Promise<boolean> => {
    try {
      const res = await fetch(`${BASE_URL}/books`, { method: 'GET' });
      return res.ok;
    } catch {
      return false;
    }
  },

  getStats: (): Promise<AdminStats> => fetchWithAuth('/admin/stats'),

  translateBookFields: (payload: {
    source_lang: 'uz' | 'ru' | 'en';
    title: string;
    author: string;
    description: string;
  }): Promise<{
    title: { uz: string; ru: string; en: string };
    author: { uz: string; ru: string; en: string };
    description: { uz: string; ru: string; en: string };
  }> =>
    fetchWithAuth('/admin/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export function getLocalizedText(
  value: LocalizedString | string | undefined | null,
  lang: 'ru' | 'uz' | 'en' = 'uz'
): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.uz || value.ru || value.en || '';
}