import { Book } from '@/types/book';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface GetBooksParams {
  search?: string;
  limit?: number;
  skip?: number;
  category_id?: number;
  language?: string;
  popular?: boolean;
}

export async function getBooks(params: GetBooksParams = {}): Promise<Book[]> {
  const queryParams = new URLSearchParams();

  if (params.search && params.search.trim() !== '') {
    queryParams.append('search', params.search.trim());
  }
  if (params.limit !== undefined) queryParams.append('limit', params.limit.toString());
  if (params.skip !== undefined) queryParams.append('skip', params.skip.toString());
  if (params.category_id !== undefined) queryParams.append('category_id', params.category_id.toString());
  if (params.language) queryParams.append('language', params.language);
  if (params.popular) queryParams.append('popular', 'true');

  const queryString = queryParams.toString();
  const url = `${API_BASE_URL}/books${queryString ? `?${queryString}` : ''}`;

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
 * Публичное получение одной книги по ID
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