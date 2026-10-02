'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import BookCard from './BookCard';
import { Book } from '@/types/book';
import { useLanguage } from '@/context/LanguageContext';

export default function PopularBooks() {
  const { lang } = useLanguage();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPopularBooks() {
      try {
        const res = await fetch('http://localhost:8000/api/v1/books/?limit=10&popular=true');
        if (!res.ok) {
          setBooks([]);
          return;
        }
        const data = await res.json();
        setBooks(Array.isArray(data) ? data : data.items || []);
      } catch (err) {
        console.error('Error loading popular books:', err);
        setBooks([]);
      } finally {
        setLoading(false);
      }
    }

    fetchPopularBooks();
  }, []);

  const titleText =
    lang === 'uz' ? 'Ommabop kitoblar' : lang === 'ru' ? 'Популярные книги' : 'Popular Books';

  const viewMoreText =
    lang === 'uz'
      ? 'Barcha kitoblarni ko‘rish'
      : lang === 'ru'
      ? 'Посмотреть все книги'
      : 'View all books';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {titleText}
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col sm:flex-row bg-slate-100/80 rounded-2xl p-4 animate-pulse border border-slate-200"
            >
              <div className="w-full sm:w-36 aspect-[3/4] bg-slate-200 rounded-xl shrink-0 mb-4 sm:mb-0" />
              <div className="flex-1 sm:pl-5 space-y-3 justify-between flex flex-col">
                <div className="space-y-2">
                  <div className="h-5 w-3/4 bg-slate-200 rounded-lg" />
                  <div className="h-4 w-1/2 bg-slate-200 rounded-md" />
                  <div className="space-y-1.5 pt-2">
                    <div className="h-3 w-1/3 bg-slate-200 rounded" />
                    <div className="h-3 w-1/4 bg-slate-200 rounded" />
                  </div>
                </div>
                <div className="h-4 w-20 bg-slate-200 rounded self-end" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}

      <div className="mt-10 flex justify-center">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-all duration-200 shadow-md active:scale-95"
        >
          <span>{viewMoreText}</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </Link>
      </div>
    </section>
  );
}