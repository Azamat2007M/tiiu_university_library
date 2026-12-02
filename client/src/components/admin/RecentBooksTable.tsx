'use client';

import Link from 'next/link';
import { BookOpen, ArrowUpRight } from 'lucide-react';
import { Book } from './../../types/book';
import { getLocalizedText } from './../../services/admin';
import { useLanguage } from '@/context/LanguageContext';

interface RecentBooksProps {
  books: Book[];
  loading?: boolean;
}

export function RecentBooksTable({ books, loading }: RecentBooksProps) {
  const { lang, t } = useLanguage();
  const dashText = t.adminDashboard;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-slate-900">{dashText.recentBooks}</h2>
        <Link
          href="/admin/books"
          className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          {dashText.allBooks} <ArrowUpRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-12 bg-slate-100 animate-pulse rounded-lg" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-8 text-sm text-slate-500">{dashText.noBooks}</div>
      ) : (
        <div className="space-y-2">
          {books.slice(0, 5).map((book) => (
            <div
              key={book.id}
              className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-100/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 line-clamp-1">
                    {getLocalizedText(book.title, lang)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {getLocalizedText(book.author, lang)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}