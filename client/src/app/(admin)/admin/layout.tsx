'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const handleLogout = () => {
    document.cookie = 'access_token=; path=/; max-age=0;';
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between p-4 min-h-screen">
        <div className="space-y-6">
          <div className="px-2 py-4 border-b border-slate-800">
            <h2 className="text-xl font-bold text-white tracking-wide">
              Library Admin
            </h2>
          </div>

          <nav className="space-y-1">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors"
            >
              📊 <span>Дашборд</span>
            </Link>
            <Link
              href="/books"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors"
            >
              📚 <span>Управление книгами</span>
            </Link>
            <Link
              href="/hero-slides"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors"
            >
              🖼️ <span>Hero-слайдеры</span>
            </Link>
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-red-400 hover:bg-slate-800 rounded-lg transition-colors font-medium"
          >
            🚪 <span>Выйти</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}