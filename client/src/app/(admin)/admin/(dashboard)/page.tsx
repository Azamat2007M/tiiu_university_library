'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bookmark, Image as ImageIcon, Plus, RefreshCw } from 'lucide-react';
import { adminApi } from '@/services/admin';
import { Book } from './../../../../types/book';
import { StatCard } from '@/components/admin/StatCard';
import { RecentBooksTable } from '@/components/admin/RecentBooksTable';
import { SystemStatusCard } from '@/components/admin/SystemStatusCard';
import { useLanguage } from '@/context/LanguageContext';

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const dashText = t.dashboard;

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    booksCount: 0,
    categoriesCount: 0,
    slidesCount: 0,
  });
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [books, categories, slides, online] = await Promise.allSettled([
        adminApi.getBooks(),
        adminApi.getCategories(),
        adminApi.getHeroSlides(),
        adminApi.checkHealth(),
      ]);

      const booksData = books.status === 'fulfilled' ? books.value : [];
      const categoriesData = categories.status === 'fulfilled' ? categories.value : [];
      const slidesData = slides.status === 'fulfilled' ? slides.value : [];

      setStats({
        booksCount: booksData.length,
        categoriesCount: categoriesData.length,
        slidesCount: slidesData.length,
      });

      setRecentBooks(booksData);
      setIsOnline(online.status === 'fulfilled' ? online.value : false);
    } catch (err) {
      console.error('Ошибка загрузки данных дашборда:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{dashText.title}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {dashText.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium px-3 py-2 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            title={dashText.refreshData}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <Link
            href="/admin/books"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus size={16} />
            {dashText.addBook}
          </Link>

          
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title={dashText.stats.totalBooks}
          value={stats.booksCount}
          subtitle={dashText.stats.totalBooksSub}
          icon={BookOpen}
          loading={loading}
        />
        <StatCard
          title={dashText.stats.categories}
          value={stats.categoriesCount}
          subtitle={dashText.stats.categoriesSub}
          icon={Bookmark}
          loading={loading}
        />
        <StatCard
          title={dashText.stats.heroSlides}
          value={stats.slidesCount}
          subtitle={dashText.stats.heroSlidesSub}
          icon={ImageIcon}
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentBooksTable books={recentBooks} loading={loading} />
        <SystemStatusCard isBackendOnline={isOnline} loading={loading} />
      </div>
    </div>
  );
}