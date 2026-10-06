'use client';

import Link from 'next/link';
import { Home, BookOpen, FileQuestion } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function NotFound() {
  const { t } = useLanguage();

  const notFoundText = t?.notFound || {
    code: '404',
    title: 'Страница не найдена',
    subtitle: 'Запрашиваемая страница не существует или была перемещена.',
    backHome: 'На главную',
    goCatalog: 'Перейти в каталог',
  };

  return (
    <div className="min-h-[80vh] bg-[#fffaf2] flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="relative inline-flex items-center justify-center">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#FFF3E0] border border-[#FFF3E0] flex items-center justify-center shadow-xs">
            <FileQuestion className="w-12 h-12 sm:w-14 sm:h-14 text-[#0f172b]" />
          </div>
          <span className="absolute -top-2 -right-2 px-3 py-1 rounded-full bg-[#0f172b] text-white text-xs font-black shadow-md">
            {notFoundText.code}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0f172b] tracking-tight">
            {notFoundText.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-sm mx-auto leading-relaxed">
            {notFoundText.subtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-[#0f172b] text-white font-bold text-xs sm:text-sm hover:bg-[#0f172b]/90 transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95"
          >
            <Home size={16} />
            <span>{notFoundText.backHome}</span>
          </Link>

          <Link
            href="/catalog"
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-white border border-[#FFF3E0] text-[#0f172b] font-bold text-xs sm:text-sm hover:bg-[#FFF3E0]/60 transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-95"
          >
            <BookOpen size={16} />
            <span>{notFoundText.goCatalog}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}