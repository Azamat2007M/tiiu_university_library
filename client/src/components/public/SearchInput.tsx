'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, BookOpen } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { useLanguage } from '@/context/LanguageContext';
import { Book } from '@/types/book';
import { LocalizedString } from '@/types/admin';
import { getBooks } from '@/services/book';

interface SearchInputProps {
  placeholder?: string;
  lang?: string;
  className?: string;
  autoFocus?: boolean;
  onSelectBookCallback?: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  className = '',
  autoFocus = false,
  onSelectBookCallback,
}) => {
  const router = useRouter();
  const { t, lang } = useLanguage();

  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Дебаунс задержка 400 мс
  const debouncedQuery = useDebounce(query, 400);

  // Автофокус при запуске (для мобильного поиска)
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Функция безошибочного получения локализованной строки книги/автора
  const getLocalized = (textObj?: LocalizedString | string | null): string => {
    if (!textObj) return '';
    if (typeof textObj === 'string') return textObj;

    const obj = textObj as Record<string, string>;
    return obj[lang] || obj['ru'] || obj['uz'] || obj['en'] || Object.values(obj)[0] || '';
  };

  // Эффект выполнения поиска
  useEffect(() => {
    const fetchSearchResults = async () => {
      const trimmed = debouncedQuery.trim();

      // Поиск активируется строго от 3 символов
      if (trimmed.length < 3) {
        setBooks([]);
        setIsOpen(false);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const data = await getBooks({
          search: trimmed,
          limit: 5,
        });

        setBooks(data.slice(0, 5)); // Не более 5 результатов
        setIsOpen(true);
      } catch (error) {
        console.error('Ошибка при поиске книг:', error);
        setBooks([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSearchResults();
  }, [debouncedQuery]);

  // Закрытие выпадающего меню при клике снаружи
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleClear = () => {
    setQuery('');
    setBooks([]);
    setIsOpen(false);
  };

  const handleSelectBook = (bookId: number) => {
    setIsOpen(false);
    setQuery('');
    if (onSelectBookCallback) {
      onSelectBookCallback();
    }
    router.push(`/catalog/${bookId}`);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Увеличенное и удобное поле ввода */}
      <div className="relative flex items-center group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-[#0f172b] transition-colors pointer-events-none" />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 3) {
              setIsLoading(true);
            }
          }}
          onFocus={() => {
            if (query.trim().length >= 3 && books.length > 0) {
              setIsOpen(true);
            }
          }}
          placeholder={t.search?.placeholder || t.navbar?.searchPlaceholder || 'Поиск книг...'}
          className="w-full h-12 sm:h-13 pl-12 pr-11 py-3 bg-white hover:bg-slate-50/90 border border-[#FFF3E0] rounded-2xl text-sm sm:text-base font-medium text-[#0f172b] placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 focus:ring-4 focus:ring-slate-100 transition-all duration-200 shadow-2xs"
        />

        {/* Кнопка очистки или индикатор загрузки */}
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-slate-500 animate-spin" />
          ) : query ? (
            <button
              onClick={handleClear}
              type="button"
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Выпадающий список результатов */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2.5 bg-white rounded-2xl shadow-xl border border-[#FFF3E0] overflow-hidden z-50 divide-y divide-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
          {books.length > 0 ? (
            <div>
              <div className="px-4 py-2.5 text-xs font-bold text-slate-400 uppercase tracking-wider bg-[#FFF3E0]/30 flex items-center justify-between">
                <span>{t.search?.resultsTitle || 'Результаты поиска'}</span>
                <span className="text-[11px] font-mono bg-slate-200/60 text-slate-600 px-2 py-0.5 rounded-full">
                  {books.length}
                </span>
              </div>

              {books.map((book) => {
                const title = getLocalized(book.title);
                const author = getLocalized(book.author);
                const categoryName = book.category ? getLocalized(book.category.name) : null;

                return (
                  <div
                    key={book.id}
                    onClick={() => handleSelectBook(book.id)}
                    className="flex items-center gap-3.5 p-3.5 hover:bg-[#FFF3E0]/40 cursor-pointer transition-colors group"
                  >
                    {/* Обложка */}
                    <div className="w-10 h-14 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border border-slate-200 flex items-center justify-center">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <BookOpen className="w-5 h-5 text-slate-400" />
                      )}
                    </div>

                    {/* Данные книги */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-semibold text-[#0f172b] truncate group-hover:text-blue-600 transition-colors">
                        {title}
                      </h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
                        {author}
                      </p>
                      {categoryName && (
                        <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                          {categoryName}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : !isLoading && query.trim().length >= 3 ? (
            <div className="p-6 text-center text-xs sm:text-sm text-slate-500">
              {t.search?.notFound || 'Ничего не найдено по запросу'}{' '}
              <span className="font-semibold text-[#0f172b]">«{query}»</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};