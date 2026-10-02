'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { Book } from '@/types/book';
import { BookOpen, ChevronRight, FileText, Globe } from 'lucide-react';

interface BookCardProps {
  book: Book;
}

export default function BookCard({ book }: BookCardProps) {
  const { lang } = useLanguage();

  const labels = {
    pageCount: lang === 'uz' ? 'Sahifa:' : lang === 'ru' ? 'Страниц:' : 'Pages:',
    language: lang === 'uz' ? 'Tili:' : lang === 'ru' ? 'Язык:' : 'Language:',
    more: lang === 'uz' ? 'Batafsil o‘qish' : lang === 'ru' ? 'Подробнее' : 'Read details',
  };

  const renderText = (value: any): string => {
    if (typeof value === 'string' || typeof value === 'number') {
      return String(value);
    }
    if (typeof value === 'object' && value !== null) {
      return value[lang] || value.ru || value.uz || value.en || '';
    }
    return '';
  };

  const getValidImageUrl = (url?: string) => {
    if (!url || url === 'string' || url === 'cover.jpg' || url.trim() === '') {
      return '/placeholder-cover.svg'; // Наша SVG-заглушка
    }
    return url;
  };

  return (
    <Link
      href={`/catalog/${book.id}`}
      className="group bg-white border border-[#FFF3E0] hover:border-slate-300 rounded-3xl p-4 sm:p-5 transition-all duration-300 hover:shadow-xl flex flex-col sm:flex-row gap-4 sm:gap-6 relative overflow-hidden"
    >
      {/* Декоративная подсветка при наведении */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#FFF3E0]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      {/* Обложка книги (аккуратная на телефоне, фиксированная на десктопе) */}
      <div className="w-28 sm:w-32 md:w-36 aspect-[3/4] shrink-0 rounded-2xl overflow-hidden bg-[#fffaf2] shadow-sm border border-[#FFF3E0] mx-auto sm:mx-0 relative">
        <img
          src={getValidImageUrl(book.cover_url)}
          alt={renderText(book.title)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder-cover.svg';
          }}
        />
      </div>

      {/* Контент карточки */}
      <div className="flex flex-col justify-between flex-1 min-w-0 relative z-10">
        <div className="space-y-2">
          
          {/* Категория, если есть */}
          {book.category?.name && (
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF3E0] text-[#0f172b] text-[10px] font-bold uppercase tracking-wider">
              {renderText(book.category.name)}
            </span>
          )}

          {/* Название книги */}
          <h3 className="text-base sm:text-lg font-black text-[#0f172b] tracking-tight line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug">
            {renderText(book.title)}
          </h3>

          {/* Автор */}
          <p className="text-xs sm:text-sm font-semibold text-slate-600 line-clamp-1">
            {renderText(book.author)}
          </p>

          {/* Характеристики (страницы, язык) */}
          <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 font-medium">
            {book.page_count > 0 && (
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-100">
                <FileText size={13} className="text-slate-400" />
                <span>{book.page_count} {labels.pageCount.toLowerCase()}</span>
              </div>
            )}
            {book.language && (
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-100">
                <Globe size={13} className="text-slate-400" />
                <span className="uppercase">{book.language}</span>
              </div>
            )}
          </div>

          {/* Описание (скрывается на маленьких экранах для компактности) */}
          {book.description && (
            <p className="text-xs text-slate-500 line-clamp-2 pt-1 leading-relaxed hidden sm:block">
              {renderText(book.description)}
            </p>
          )}
        </div>

        {/* Кнопка «Подробнее» внизу карточки */}
        <div className="pt-4 mt-3 border-t border-[#FFF3E0] flex items-center justify-between">
          <span className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
            Digital Library
          </span>
          <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0f172b] group-hover:text-blue-600 transition-colors">
            <span>{labels.more}</span>
            <div className="w-7 h-7 rounded-full bg-[#FFF3E0] group-hover:bg-blue-600 group-hover:text-white transition-all flex items-center justify-center">
              <ChevronRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </div>
          </span>
        </div>
      </div>
    </Link>
  );
}