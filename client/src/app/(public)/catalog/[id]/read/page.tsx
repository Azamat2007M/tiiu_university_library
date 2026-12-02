'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  BookOpen,
  Loader2,
  Bookmark,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Book } from '@/types/book';
import { useLanguage } from '@/context/LanguageContext';
import PdfCanvasReader from '@/components/public/PdfCanvasReader';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

type ThemeMode = 'light' | 'sepia' | 'dark';

export default function BookReadPage() {
  const params = useParams();
  const id = params?.id;
  const { lang, t } = useLanguage();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<ThemeMode>('sepia');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const readerContainerRef = useRef<HTMLDivElement>(null);

  const renderText = (value: any): string => {
    if (!value) return '';
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    if (typeof value === 'object') return value[lang] || value.uz || value.ru || value.en || '';
    return '';
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    async function fetchBook() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/books/${id}`);
        if (!res.ok) throw new Error('Книга не найдена');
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

  const toggleFullscreen = () => {
    if (!readerContainerRef.current) return;

    if (!document.fullscreenElement) {
      readerContainerRef.current
        .requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
        })
        .catch((err) => console.error(err));
    } else {
      document
        .exitFullscreen()
        .then(() => {
          setIsFullscreen(false);
        })
        .catch((err) => console.error(err));
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fffaf2] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-[#0f172b]">
          <Loader2 className="w-9 h-9 animate-spin text-[#0f172b]" />
          <p className="text-sm font-medium">{t.reader.loadingBook}</p>
        </div>
      </div>
    );
  }

  if (error || !book || !book.file_url) {
    return (
      <div className="min-h-screen bg-[#fffaf2] flex items-center justify-center p-4">
        <div className="bg-white border border-[#FFF3E0] p-6 sm:p-8 rounded-3xl shadow-sm text-center max-w-md w-full">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#0f172b] mb-2">{t.reader.notFound}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-6">{t.reader.notFoundDesc}</p>
          <Link
            href={`/catalog/${id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f172b] text-white font-medium text-xs sm:text-sm hover:bg-[#0f172b]/90 transition-colors"
          >
            <ArrowLeft size={16} />
            {t.reader.backToBook}
          </Link>
        </div>
      </div>
    );
  }

  const title = renderText(book.title);
  const author = renderText(book.author);

  const themeStyles = {
    light: {
      bg: 'bg-slate-100',
      headerBg: 'bg-white/95 border-slate-200 text-[#0f172b]',
      dockBg: 'bg-white/90 border-slate-200 text-[#0f172b]',
      buttonHover: 'active:bg-slate-100 text-slate-700',
      activeThemeBtn: 'bg-[#0f172b] text-white shadow-xs',
    },
    sepia: {
      bg: 'bg-[#f4ecd8]',
      headerBg: 'bg-[#e8dcbf]/95 border-[#d8c8a8] text-[#433422]',
      dockBg: 'bg-[#e8dcbf]/90 border-[#d8c8a8] text-[#433422]',
      buttonHover: 'active:bg-[#dfcfad] text-[#433422]',
      activeThemeBtn: 'bg-[#5c4730] text-white shadow-xs',
    },
    dark: {
      bg: 'bg-[#0b0f19]',
      headerBg: 'bg-[#111827]/95 border-slate-800 text-slate-100',
      dockBg: 'bg-[#111827]/90 border-slate-800 text-slate-100',
      buttonHover: 'active:bg-slate-800 text-slate-300',
      activeThemeBtn: 'bg-blue-600 text-white shadow-xs',
    },
  }[theme];

  return (
    <div
      ref={readerContainerRef}
      onContextMenu={(e) => e.preventDefault()}
      draggable={false}
      className={`min-h-screen flex flex-col transition-colors duration-300 relative select-none ${themeStyles.bg}`}
    >
      <header
        className={`h-14 sm:h-16 px-3 sm:px-6 border-b flex items-center justify-between shrink-0 sticky top-0 z-30 backdrop-blur-md transition-colors ${themeStyles.headerBg}`}
      >
        <Link
          href={`/catalog/${id}`}
          className={`flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors shrink-0 ${themeStyles.buttonHover}`}
          title={t.reader.backToBook}
        >
          <ArrowLeft size={20} />
          <span className="hidden sm:inline">{t.reader.backToBook}</span>
        </Link>

        <div className="truncate text-center px-2 flex-1 max-w-md">
          <h1 className="text-xs sm:text-sm font-bold truncate leading-tight">{title}</h1>
          <p className="text-[10px] sm:text-xs opacity-70 truncate font-medium mt-0.5">
            {author}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {totalPages > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-black/5 tabular-nums">
              {currentPage} / {totalPages}
            </span>
          )}

          <div className="hidden sm:flex items-center bg-black/5 p-1 rounded-xl gap-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              disabled={zoom <= 0.5}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors disabled:opacity-40 ${themeStyles.buttonHover}`}
              title="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              disabled={zoom >= 2.5}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors disabled:opacity-40 ${themeStyles.buttonHover}`}
              title="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
          </div>

          <div className="hidden sm:flex items-center bg-black/5 p-1 rounded-xl gap-0.5">
            <button
              onClick={() => setTheme('light')}
              className={`p-1.5 rounded-lg text-xs cursor-pointer font-semibold transition-all ${
                theme === 'light' ? themeStyles.activeThemeBtn : 'opacity-60 hover:opacity-100'
              }`}
              title={t.reader.themeLight}
            >
              <Sun size={16} />
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`p-1.5 rounded-lg text-xs cursor-pointer font-semibold transition-all ${
                theme === 'sepia' ? themeStyles.activeThemeBtn : 'opacity-60 hover:opacity-100'
              }`}
              title={t.reader.themeSepia}
            >
              <Bookmark size={16} />
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1.5 rounded-lg cursor-pointer text-xs font-semibold transition-all ${
                theme === 'dark' ? themeStyles.activeThemeBtn : 'opacity-60 hover:opacity-100'
              }`}
              title={t.reader.themeDark}
            >
              <Moon size={16} />
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className={`hidden sm:flex cursor-pointer p-2 rounded-xl transition-colors ${themeStyles.buttonHover}`}
            title={t.reader.fullscreen}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full flex justify-center px-2 sm:px-4 md:px-6 pb-20 sm:pb-6 overflow-y-auto">
        <div className="w-full max-w-5xl flex flex-col items-center">
          <PdfCanvasReader
            fileUrl={book.file_url}
            theme={theme}
            zoom={zoom}
            onDocumentLoad={(total) => setTotalPages(total)}
            onPageChange={(page) => setCurrentPage(page)}
            loadingText={t.reader.loadingBook}
            errorText={t.reader.errLoadDoc}
          />
        </div>
      </main>

      <div className="sm:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-md">
        <div
          className={`flex items-center justify-between px-2 py-1.5 rounded-2xl border shadow-xl backdrop-blur-lg transition-colors ${themeStyles.dockBg}`}
        >
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setTheme('light')}
              aria-label={t.reader.themeLight}
              title={t.reader.themeLight}
              className={`p-2 rounded-xl transition-all ${
                theme === 'light' ? themeStyles.activeThemeBtn : 'opacity-70'
              }`}
            >
              <Sun size={16} />
            </button>

            <button
              onClick={() => setTheme('sepia')}
              aria-label={t.reader.themeSepia}
              title={t.reader.themeSepia}
              className={`p-2 rounded-xl transition-all ${
                theme === 'sepia' ? themeStyles.activeThemeBtn : 'opacity-70'
              }`}
            >
              <Bookmark size={16} />
            </button>

            <button
              onClick={() => setTheme('dark')}
              aria-label={t.reader.themeDark}
              title={t.reader.themeDark}
              className={`p-2 rounded-xl transition-all ${
                theme === 'dark' ? themeStyles.activeThemeBtn : 'opacity-70'
              }`}
            >
              <Moon size={16} />
            </button>
          </div>

          <div className="w-[1px] h-5 bg-current opacity-20" />

          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              disabled={zoom <= 0.5}
              aria-label="Zoom out"
              title="Zoom out"
              className={`p-2 rounded-xl transition-colors disabled:opacity-40 ${themeStyles.buttonHover}`}
            >
              <ZoomOut size={16} />
            </button>

            <span className="text-[11px] font-bold min-w-[38px] text-center tabular-nums">
              {Math.round(zoom * 100)}%
            </span>

            <button
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              disabled={zoom >= 2.5}
              aria-label="Zoom in"
              title="Zoom in"
              className={`p-2 rounded-xl transition-colors disabled:opacity-40 ${themeStyles.buttonHover}`}
            >
              <ZoomIn size={16} />
            </button>
          </div>

          <div className="w-[1px] h-5 bg-current opacity-20" />

          <button
            onClick={toggleFullscreen}
            aria-label={t.reader.fullscreen}
            title={t.reader.fullscreen}
            className={`p-2 rounded-xl transition-colors ${themeStyles.buttonHover}`}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}