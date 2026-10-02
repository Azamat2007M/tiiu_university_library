import { Book } from '@/types/book';

// Базовый URL бэкенда FastAPI
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface GetBooksParams {
  search?: string;
  limit?: number;
  skip?: number;
  category_id?: number;
  language?: string;
  popular?: boolean;
}

/**
 * Получение списка книг с возможностью фильтрации и поиска
 */
export async function getBooks(params: GetBooksParams = {}): Promise<Book[]> {
  const queryParams = new URLSearchParams();

  if (params.search) queryParams.append('search', params.search);
  if (params.limit !== undefined) queryParams.append('limit', params.limit.toString());
  if (params.skip !== undefined) queryParams.append('skip', params.skip.toString());
  if (params.category_id !== undefined) queryParams.append('category_id', params.category_id.toString());
  if (params.language) queryParams.append('language', params.language);
  if (params.popular) queryParams.append('popular', 'true');

  const url = `${API_BASE_URL}/books?${queryParams.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Ошибка загрузки книг: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Получение одной книги по ID
 */
export async function getBookById(id: number): Promise<Book> {
  const response = await fetch(`${API_BASE_URL}/books/${id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Книга с ID ${id} не найдена`);
  }

  return response.json();
}