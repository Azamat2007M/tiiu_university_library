'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bookmark, Image as ImageIcon, Users, Plus, RefreshCw } from 'lucide-react';
import { adminApi, AdminStats } from '@/services/admin';
import { Book } from './../../../../types/book';
import { StatCard } from '@/components/admin/StatCard';
import { RecentBooksTable } from '@/components/admin/RecentBooksTable';
import { SystemStatusCard } from '@/components/admin/SystemStatusCard';
import { DashboardCharts } from '@/components/admin/DashboardCharts';
import { useLanguage } from '@/context/LanguageContext';

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const dashText = t.dashboard;

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, booksRes, onlineRes] = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getBooks({ limit: 5 }),
        adminApi.checkHealth(),
      ]);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      }
      setRecentBooks(booksRes.status === 'fulfilled' ? booksRes.value : []);
      setIsOnline(onlineRes.status === 'fulfilled' ? onlineRes.value : false);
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title={dashText.stats.totalBooks}
          value={stats?.total_books ?? 0}
          subtitle={dashText.stats.totalBooksSub}
          icon={BookOpen}
          loading={loading}
        />
        <StatCard
          title={dashText.stats.categories}
          value={stats?.total_categories ?? 0}
          subtitle={dashText.stats.categoriesSub}
          icon={Bookmark}
          loading={loading}
        />
        <StatCard
          title={dashText.stats.heroSlides}
          value={stats?.total_hero_slides ?? 0}
          subtitle={dashText.stats.heroSlidesSub}
          icon={ImageIcon}
          loading={loading}
        />
        <StatCard
          title={dashText.stats.onlineNow}
          value={stats?.online_now ?? 1}
          subtitle={dashText.stats.onlineNowSub}
          icon={Users}
          loading={loading}
          isLive
        />
      </div>

      <DashboardCharts stats={stats} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentBooksTable books={recentBooks} loading={loading} />
        <SystemStatusCard isBackendOnline={isOnline} loading={loading} />
      </div>
    </div>
  );
}