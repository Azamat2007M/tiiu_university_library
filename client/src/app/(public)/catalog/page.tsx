'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, BookOpen, Filter, X, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useDebounce } from '@/hooks/useDebounce';
import { Book } from '@/types/book';
import { LocalizedString } from '@/types/admin';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const LIMIT_PER_PAGE = 10;

interface Category {
  id: number;
  name: LocalizedString;
  slug: string;
}

export default function CatalogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const [, startTransition] = useTransition();

  // Параметры из URL или дефолтные
  const initialCategory = searchParams.get('category') ? Number(searchParams.get('category')) : null;
  const initialSearch = searchParams.get('search') || '';
  const initialPage = searchParams.get('page') ? Number(searchParams.get('page')) : 1;

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(initialCategory);
  const [currentPage, setCurrentPage] = useState(initialPage);

  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const debouncedSearch = useDebounce(searchQuery, 500);

  const labels = {
    title: lang === 'uz' ? 'Kitoblar Katalogi' : lang === 'ru' ? 'Каталог книг' : 'Book Catalog',
    subtitle: lang === 'uz' ? 'Barcha o‘quv materiallari va adabiyotlar' : lang === 'ru' ? 'Все учебные материалы и литература' : 'All educational materials and literature',
    searchPlaceholder: lang === 'uz' ? 'Kitob nomi yoki muallif bo‘yicha qidirish...' : lang === 'ru' ? 'Поиск по названию или автору...' : 'Search by title or author...',
    allCategories: lang === 'uz' ? 'Barcha kategoriyalar' : lang === 'ru' ? 'Все категории' : 'All Categories',
    notFound: lang === 'uz' ? 'Kitoblar topilmadi' : lang === 'ru' ? 'Книги не найдены' : 'No books found',
    notFoundDesc: lang === 'uz' ? 'Siz kiritgan qidiruv shartiga mos keladigan kitob topilmadi.' : lang === 'ru' ? 'По вашему запросу не удалось найти подходящих книг.' : 'No books matching your criteria were found.',
    pages: lang === 'uz' ? 'sahifa' : lang === 'ru' ? 'страниц' : 'pages',
    readOnline: lang === 'uz' ? 'O‘qish' : lang === 'ru' ? 'Читать' : 'Read',
  };

  const getLocalized = (textObj?: LocalizedString | string | null): string => {
    if (!textObj) return '';
    if (typeof textObj === 'string') return textObj;
    const obj = textObj as Record<string, string>;
    return obj[lang] || obj['ru'] || obj['uz'] || obj['en'] || Object.values(obj)[0] || '';
  };

  // Загрузка категорий при монтировании
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch(`${API_BASE_URL}/categories/`);
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (err) {
        console.error('Ошибка загрузки категорий:', err);
      }
    }
    fetchCategories();
  }, []);

  // Синхронизация состояния с URL при изменении фильтров
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category', selectedCategory.toString());
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (currentPage > 1) params.set('page', currentPage.toString());

    startTransition(() => {
      router.push(`/catalog?${params.toString()}`, { scroll: false });
    });
  }, [selectedCategory, debouncedSearch, currentPage, router]);

  // Загрузка книг с бэкенда с учетом пагинации (skip/limit), категории и поиска
  useEffect(() => {
    async function fetchBooks() {
      setIsLoading(true);
      try {
        const skip = (currentPage - 1) * LIMIT_PER_PAGE;
        const queryParams = new URLSearchParams();
        queryParams.append('limit', (LIMIT_PER_PAGE + 1).toString()); // Загружаем на 1 больше, чтобы понять, есть ли следующая страница
        queryParams.append('skip', skip.toString());
        if (selectedCategory) queryParams.append('category_id', selectedCategory.toString());
        if (debouncedSearch.trim()) queryParams.append('search', debouncedSearch.trim());

        const res = await fetch(`${API_BASE_URL}/books?${queryParams.toString()}`);
        if (res.ok) {
          const data: Book[] = await res.json();
          // Если получили больше LIMIT_PER_PAGE, значит есть следующая страница
          setBooks(data.slice(0, LIMIT_PER_PAGE));
          setTotalCount(data.length > LIMIT_PER_PAGE ? skip + LIMIT_PER_PAGE + 1 : skip + data.length);
        } else {
          setBooks([]);
        }
      } catch (err) {
        console.error('Ошибка загрузки книг:', err);
        setBooks([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchBooks();
  }, [selectedCategory, debouncedSearch, currentPage]);

  // Сброс страницы на 1 при изменении поиска или категории
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, debouncedSearch]);

  // Генерация умной пагинации (максимум 5 кнопок + точки)
  const totalPages = Math.ceil(totalCount / LIMIT_PER_PAGE) || (books.length === LIMIT_PER_PAGE ? currentPage + 1 : currentPage);

  const getPaginationPages = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-[#fffaf2] py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Шапка страницы */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#FFF3E0] pb-6">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-[#0f172b] tracking-tight">
              {labels.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {labels.subtitle}
            </p>
          </div>

          {/* Поиск по каталогу */}
          <div className="w-full md:w-80 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#FFF3E0] rounded-2xl text-xs sm:text-sm font-medium text-[#0f172b] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f172b]/10 shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Фильтры по категориям (Горизонтальный скролл для мобилок) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              selectedCategory === null
                ? 'bg-[#0f172b] text-white shadow-md'
                : 'bg-white border border-[#FFF3E0] text-slate-600 hover:bg-[#FFF3E0]/50'
            }`}
          >
            {labels.allCategories}
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#0f172b] text-white shadow-md'
                    : 'bg-white border border-[#FFF3E0] text-slate-600 hover:bg-[#FFF3E0]/50'
                }`}
              >
                {getLocalized(cat.name)}
              </button>
            );
          })}
        </div>

        {/* Основной контент: Список книг */}
        {isLoading ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#0f172b]" />
            <p className="text-xs sm:text-sm font-medium text-slate-500">Загрузка каталога...</p>
          </div>
        ) : books.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
            {books.map((book) => {
              const title = getLocalized(book.title);
              const author = getLocalized(book.author);
              const categoryName = book.category ? getLocalized(book.category.name) : null;

              return (
                <Link
                  key={book.id}
                  href={`/catalog/${book.id}`}
                  className="bg-white border border-[#FFF3E0] rounded-2xl p-3 sm:p-4 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
                >
                  <div>
                    {/* Обложка */}
                    <div className="w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#FFF3E0] relative mb-3 border border-[#FFF3E0]">
                      <img
                        src={book.cover_url || '/placeholder-cover.svg'}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder-cover.svg';
                        }}
                      />
                    </div>

                    {/* Категория */}
                    {categoryName && (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#FFF3E0]/60 text-[#0f172b] text-[10px] font-semibold mb-1 truncate max-w-full">
                        {categoryName}
                      </span>
                    )}

                    {/* Название */}
                    <h3 className="text-xs sm:text-sm font-bold text-[#0f172b] line-clamp-2 group-hover:text-blue-600 transition-colors leading-tight">
                      {title}
                    </h3>

                    {/* Автор */}
                    <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1 mt-1 font-medium">
                      {author}
                    </p>
                  </div>

                  {/* Футер карточки */}
                  <div className="pt-3 mt-3 border-t border-[#FFF3E0] flex items-center justify-between text-[10px] sm:text-xs text-slate-400 font-medium">
                    <span>{book.page_count} {labels.pages}</span>
                    <span className="text-blue-600 font-bold group-hover:underline flex items-center gap-1">
                      <BookOpen size={13} />
                      {labels.readOnline}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="min-h-[40vh] bg-white border border-[#FFF3E0] rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-xs">
            <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
            <h3 className="text-base sm:text-lg font-bold text-[#0f172b] mb-1">{labels.notFound}</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mb-6">{labels.notFoundDesc}</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory(null);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0f172b] text-white font-semibold text-xs sm:text-sm hover:bg-[#0f172b]/90 transition-all"
            >
              Сбросить фильтры
            </button>
          </div>
        )}

        {/* Пагинация (Слайдер страниц: максимум 5 кнопок + точки) */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 pt-6">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white border border-[#FFF3E0] text-[#0f172b] font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FFF3E0]/60 transition-all flex items-center gap-1"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">Назад</span>
            </button>

            {getPaginationPages().map((page, index) => {
              if (page === '...') {
                return (
                  <span key={`dots-${index}`} className="px-2 text-slate-400 font-bold text-xs">
                    ...
                  </span>
                );
              }

              const pageNum = Number(page);
              const isActive = currentPage === pageNum;

              return (
                <button
                  key={`page-${pageNum}`}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center ${
                    isActive
                      ? 'bg-[#0f172b] text-white shadow-md'
                      : 'bg-white border border-[#FFF3E0] text-slate-700 hover:bg-[#FFF3E0]/60'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((prev) => (books.length === LIMIT_PER_PAGE ? prev + 1 : prev))}
              disabled={books.length < LIMIT_PER_PAGE}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white border border-[#FFF3E0] text-[#0f172b] font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FFF3E0]/60 transition-all flex items-center gap-1"
            >
              <span className="hidden sm:inline">Вперед</span>
              <ChevronRight size={16} />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}