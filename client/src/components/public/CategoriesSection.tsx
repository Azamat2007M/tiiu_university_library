'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { LocalizedString } from '@/types/admin';
import CategoryBar from '@/components/CategoryBar';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

interface Category {
  id: number;
  name: LocalizedString;
  slug: string;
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
      <div className="flex items-center gap-2 overflow-x-auto py-2 scrollbar-none">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-10 w-32 bg-white/60 border border-[#FFF3E0] animate-pulse rounded-2xl shrink-0" />
        ))}
      </div>
    );
  }

  if (categories.length === 0) return null;

  return (
    <CategoryBar className="py-2">
      <Link
        href="/catalog"
        className="px-5 py-2.5 bg-[#0f172b] text-white text-xs sm:text-sm font-bold rounded-2xl whitespace-nowrap shadow-xs hover:bg-[#0f172b]/90 transition-all shrink-0"
      >
        {t?.catalog?.allCategories || 'Barcha kategoriyalar'}
      </Link>

      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/catalog?category=${cat.id}`}
          className="px-5 py-2.5 bg-white border border-[#FFF3E0] text-[#0f172b] hover:border-blue-300 hover:text-blue-600 text-xs sm:text-sm font-bold rounded-2xl whitespace-nowrap shadow-2xs hover:shadow-xs transition-all shrink-0"
        >
          {getLocalized(cat.name)}
        </Link>
      ))}
    </CategoryBar>
  );
}