import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLocalizedText(
  value: any,
  lang: 'ru' | 'uz' | 'en' = 'ru'
): string {
  if (!value) return '';

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'object') {
    return value[lang] || value.ru || value.uz || value.en || '';
  }

  return String(value);
}