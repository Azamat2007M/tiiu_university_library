'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export interface BookItem {
  id: number;
  title: string;
  author: string;
  resource_type?: string;
  year?: number | string;
  language?: string;
  description?: string;
  cover_image_url?: string;
}

interface BookCardProps {
  book: BookItem;
}

export default function BookCard({ book }: BookCardProps) {
  const { lang } = useLanguage();

  const labels = {
    resourceType: lang === 'uz' ? 'Resurs turi:' : lang === 'ru' ? 'Тип ресурса:' : 'Resource type:',
    year: lang === 'uz' ? 'Nashr yili:' : lang === 'ru' ? 'Год издания:' : 'Published year:',
    language: lang === 'uz' ? 'Tili:' : lang === 'ru' ? 'Язык:' : 'Language:',
    more: lang === 'uz' ? 'Batafsil' : lang === 'ru' ? 'Подробнее' : 'Details',
  };

    const renderText = (value: any): string => {
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
    }
    if (typeof value === 'object' && value !== null) {
        return value.ru || value.uz || value.en || '';
    }
    return '';
    };

  return (
    <div className="flex flex-col sm:flex-row bg-[#f1f5f9]/60 hover:bg-[#f1f5f9] border border-slate-200/80 rounded-2xl p-4 transition-all duration-300 hover:shadow-lg group">
      <div className="w-full sm:w-36 md:w-40 aspect-[3/4] shrink-0 rounded-xl overflow-hidden bg-slate-200 shadow-sm mb-4 sm:mb-0">
        <img
          src={book.cover_image_url || '/placeholder-book.jpg'}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      </div>

      <div className="flex flex-col justify-between sm:pl-5 flex-1 min-w-0">
        <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight line-clamp-1 group-hover:text-blue-600 transition-colors">
            {renderText(book.title)}
            </h3>

            <p className="text-sm font-medium text-blue-500 line-clamp-1">
            {renderText(book.author)}
            </p>

            <div className="text-xs text-slate-600 space-y-1 pt-1">
            {book.resource_type && (
                <p className="flex items-center gap-1">
                <span className="text-slate-400 font-normal">{labels.resourceType}</span>
                <span className="font-semibold text-slate-800">{renderText(book.resource_type)}</span>
                </p>
            )}
            {book.year && (
                <p className="flex items-center gap-1">
                <span className="text-slate-400 font-normal">{labels.year}</span>
                <span className="font-semibold text-slate-800">{renderText(book.year)}</span>
                </p>
            )}
            {book.language && (
                <p className="flex items-center gap-1">
                <span className="text-slate-400 font-normal">{labels.language}</span>
                <span className="font-semibold text-slate-800">{renderText(book.language)}</span>
                </p>
            )}
            </div>

            {book.description && (
            <p className="text-xs text-slate-500 line-clamp-3 pt-1 leading-relaxed">
                {renderText(book.description)}
            </p>
            )}
        </div>

        <div className="pt-4 flex justify-end">
          <Link
            href={`/catalog/${book.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 transition-colors group-hover:translate-x-1 duration-200"
          >
            <span>{labels.more}</span>
            <svg className="w-4 h-4 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}