'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Download,
  Bookmark,
  Loader2,
} from 'lucide-react';
import { Book } from '@/types/book';
import { useLanguage } from '@/context/LanguageContext';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export default function BookDetailPage() {
  const params = useParams();
  const id = params?.id;
  const { lang } = useLanguage();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const labels = {
    back: lang === 'uz' ? 'Katalogga qaytish' : lang === 'ru' ? 'Назад в каталог' : 'Back to catalog',
    readOnline: lang === 'uz' ? 'Onlayn o‘qish' : lang === 'ru' ? 'Читать онлайн' : 'Read online',
    downloadPdf: lang === 'uz' ? 'PDF yuklab olish' : lang === 'ru' ? 'Скачать PDF' : 'Download PDF',
    detailsTitle: lang === 'uz' ? 'Kitob haqida' : lang === 'ru' ? 'Описание книги' : 'About the book',
    category: lang === 'uz' ? 'Kategoriya' : lang === 'ru' ? 'Категория' : 'Category',
    pages: lang === 'uz' ? 'Sahifalar soni' : lang === 'ru' ? 'Количество страниц' : 'Page count',
    language: lang === 'uz' ? 'Tili' : lang === 'ru' ? 'Язык издания' : 'Language',
    notFound: lang === 'uz' ? 'Kitob topilmadi' : lang === 'ru' ? 'Книга не найдена' : 'Book not found',
  };

  const renderText = (value: any): string => {
    if (!value) return '';
    if (typeof value === 'string' || typeof value === 'number') {
      return String(value);
    }
    if (typeof value === 'object') {
      return value[lang] || value.ru || value.uz || value.en || '';
    }
    return '';
  };

  const getValidImageUrl = (url?: string) => {
    if (!url || url === 'string' || url === 'cover.jpg') {
      return '/placeholder-cover.svg';
    }
    return url;
  };

  useEffect(() => {
    async function fetchBook() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/books/${id}`);
        if (!res.ok) {
          throw new Error('Книга не найдена');
        }
        const data = await res.json();
        setBook(data);
      } catch (err: any) {
        setError(err.message || 'Ошибка загрузки');
      } finally {
        setLoading(false);
      }
    }

    fetchBook();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#fffaf2] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-[#0f172b]">
          <Loader2 className="w-8 h-8 animate-spin text-[#0f172b]" />
          <p className="text-sm font-medium">Загрузка информации о книге...</p>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-[70vh] bg-[#fffaf2] flex items-center justify-center p-4">
        <div className="bg-white border border-[#FFF3E0] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-sm text-center max-w-md w-full">
          <h2 className="text-lg sm:text-xl font-bold text-[#0f172b] mb-2">{labels.notFound}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-6">
            Запрошенная книга не существует или была удалена из библиотеки.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f172b] text-white font-medium text-xs sm:text-sm hover:bg-[#0f172b]/90 transition-colors"
          >
            <ArrowLeft size={16} />
            {labels.back}
          </Link>
        </div>
      </div>
    );
  }

  const title = renderText(book.title);
  const author = renderText(book.author);
  const description = renderText(book.description);
  const categoryName = renderText(book.category?.name);

  // Ссылка для скачивания через прокси без откровений встроенных плееров
  const ext = book.file_url ? book.file_url.split('.').pop()?.split('?')[0] || 'pdf' : 'pdf';
  const cleanTitle = title ? title.replace(/[/\\?%*:|"<>]/g, '_') : 'book';
  const downloadFileName = `${cleanTitle}.${ext}`;
  const downloadProxyUrl = book.file_url
    ? `/api/download?url=${encodeURIComponent(book.file_url)}&filename=${encodeURIComponent(downloadFileName)}`
    : '#';

  return (
    <div className="bg-[#fffaf2] min-h-screen py-4 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
        
        {/* Кнопка "Назад" */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white hover:bg-[#FFF3E0] text-[#0f172b] border border-[#FFF3E0] text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <ArrowLeft size={16} />
            <span>{labels.back}</span>
          </Link>
        </div>

        {/* Главная Карточка Книги */}
        <div className="bg-white border border-[#FFF3E0] rounded-2xl sm:rounded-3xl p-4 sm:p-8 md:p-10 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10">
          
          {/* Обложка и Характеристики (Левая Колонка) */}
          <div className="md:col-span-5 w-full lg:col-span-4 flex flex-col items-center">
            <div className="w-full max-w-[220px] sm:max-w-[280px] aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-[#FFF3E0] shadow-md border border-[#FFF3E0] relative group">
              <img
                src={getValidImageUrl(book.cover_url)}
                alt={title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>        
          </div>

          {/* Информация и Кнопки (Правая Колонка) */}
          <div className="md:col-span-7 lg:col-span-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3 sm:space-y-4">
              
              {/* Категория */}
              {categoryName && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3E0] text-[#0f172b] text-xs font-semibold">
                  <Bookmark size={13} className="text-[#0f172b]" />
                  <span>{categoryName}</span>
                </div>
              )}

              {/* Название книги и Автор */}
              <div>
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-[#0f172b] tracking-tight leading-snug sm:leading-tight">
                  {title}
                </h1>
                <p className="text-base sm:text-lg font-semibold text-blue-600 mt-1 sm:mt-2">
                  {author}
                </p>
              </div>

            <div className="w-full  mt-4 sm:mt-6 grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="bg-[#fffaf2] w-full border border-[#FFF3E0] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                    <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 uppercase tracking-wider">{labels.pages}</p>
                    <p className="text-sm sm:text-base font-bold text-[#0f172b] mt-0.5">{book.page_count || '—'}</p>
                </div>
                <div className="bg-[#fffaf2] border border-[#FFF3E0] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                    <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 uppercase tracking-wider">{labels.language}</p>
                    <p className="text-sm sm:text-base font-bold text-[#0f172b] mt-0.5 uppercase">{book.language || 'UZ'}</p>
                </div>
            </div>

              {/* КНОПКИ ДЕЙСТВИЙ (Пирамида/Вертикальная стопка на мобильном) */}
              <div className="pt-2 flex flex-col sm:flex-col items-stretch gap-3 w-full">
                
                <Link
                  href={`/catalog/${book.id}/read`}
                  className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl bg-[#0f172b] hover:bg-[#0f172b]/90 text-white font-bold text-xs sm:text-sm transition-all shadow-md active:scale-98"
                >
                  <BookOpen size={18} className="shrink-0" />
                  <span className="truncate">{labels.readOnline}</span>
                </Link>

                {book.file_url && (
                  <a
                    href={downloadProxyUrl}
                    download={downloadFileName}
                    className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl bg-[#FFF3E0] hover:bg-[#FFF3E0]/80 text-[#0f172b] font-bold text-xs sm:text-sm transition-all border border-[#FFF3E0] active:scale-98"
                  >
                    <Download size={18} className="shrink-0" />
                    <span className="truncate">{labels.downloadPdf}</span>
                  </a>
                )}

              </div>
            </div>

            {/* Описание книги */}
            <div className="pt-4 sm:pt-6 border-t border-[#FFF3E0] space-y-2 sm:space-y-3">
              <h3 className="text-base sm:text-lg font-bold text-[#0f172b]">{labels.detailsTitle}</h3>
              {description ? (
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {description}
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-slate-400 italic">Описание для этой книги пока не добавлено.</p>
              )}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}