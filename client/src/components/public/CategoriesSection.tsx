'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { LocalizedString } from '@/types/admin';
import { Layers, ChevronRight } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

interface Category {
  id: number;
  name: LocalizedString;
  slug: string;
  description?: LocalizedString;
}

export default function CategoriesSection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const { lang, t } = useLanguage();

  const getLocalized = (textObj?: LocalizedString | string | null): string => {
    if (!textObj) return '';
    if (typeof textObj === 'string') return textObj;
    const obj = textObj as Record<string, string>;
    return obj[lang] || obj['ru'] || obj['uz'] || obj['en'] || Object.values(obj)[0] || '';
  };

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
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  if (loading) {
    return (
      <div className="py-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-[#FFF3E0]/40 animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  if (categories.length === 0) return null;

  return (
    <section className="py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black text-[#0f172b]">
            {t?.catalog?.categories || 'Категории книг'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {t?.catalog?.categoriesDesc || 'Выберите категорию, чтобы найти книги по интересующей вас теме.'}
          </p>
        </div>
        <Link
          href="/catalog"
          className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
        >
          <span>{t?.catalog?.allCategories || 'В каталог'}</span>
          <ChevronRight size={16} />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/catalog?category=${cat.id}`}
            className="group p-5 bg-white border border-[#FFF3E0] hover:border-blue-200 rounded-2xl transition-all duration-200 shadow-2xs hover:shadow-md hover:-translate-y-1 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFF3E0] group-hover:bg-blue-50 text-slate-700 group-hover:text-blue-600 flex items-center justify-center transition-colors">
                <Layers size={20} />
              </div>
              <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-600 transition-colors" />
            </div>

            <div>
              <h3 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors text-base line-clamp-1">
                {getLocalized(cat.name)}
              </h3>
              {cat.description && (
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {getLocalized(cat.description)}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}