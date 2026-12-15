'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Search, RefreshCw, BookOpen, Edit2, FileText, AlertTriangle, ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-react';
import { adminApi, getLocalizedText, BookPayload, GetBooksParams } from '@/services/admin';
import { Book } from '@/types/book';
import { Category } from '@/types/category';
import { HeroSlide } from '@/types/admin';
import { useLanguage } from '@/context/LanguageContext';
import { BookModal } from '@/components/admin/BookModal';
import { ExportBooksModal } from '@/components/admin/ExportBooksModal';
import { useDebounce } from '@/hooks/useDebounce';

const deleteModalTranslations = {
  ru: {
    title: 'Удаление книги',
    confirmText: 'Вы уверены, что хотите удалить эту книгу?',
    cannotDeleteText: 'Вам нельзя удалить эту книгу, так как она прикреплена к Hero-слайдеру.',
    cancelBtn: 'Отмена',
    deleteBtn: 'Удалить',
    closeBtn: 'Понятно',
  },
  uz: {
    title: 'Kitobni öçiriş',
    confirmText: 'Uşbu kitobni öçirişga işonçingiz komilmi?',
    cannotDeleteText: 'Uşbu kitobni öçirib bölmaydi, çunki u Hero-slayderga biriktirilgan.',
    cancelBtn: 'Bekor qiliş',
    deleteBtn: 'Öçiriş',
    closeBtn: 'Tuşunarli',
  },
  en: {
    title: 'Delete Book',
    confirmText: 'Are you sure you want to delete this book?',
    cannotDeleteText: 'You cannot delete this book because it is attached to a Hero slider.',
    cancelBtn: 'Cancel',
    deleteBtn: 'Delete',
    closeBtn: 'Got it',
  },
};

const paginationTranslations = {
  ru: {
    prev: 'Назад',
    next: 'Вперед',
    showing: 'Показано',
    of: 'из',
    books: 'книг',
  },
  uz: {
    prev: 'Oldingi',
    next: 'Keyingi',
    showing: 'Körsatildi',
    of: 'dan',
    books: 'kitoblar',
  },
  en: {
    prev: 'Previous',
    next: 'Next',
    showing: 'Showing',
    of: 'of',
    books: 'books',
  },
};

const PAGE_SIZE = 10;

export default function BooksPage() {
  const { lang, t } = useLanguage();
  const text = t.adminBooks;
  const currentLang = (lang as 'ru' | 'uz' | 'en') || 'ru';
  const deleteT = deleteModalTranslations[currentLang] || deleteModalTranslations.ru;
  const pagT = paginationTranslations[currentLang] || paginationTranslations.ru;

  const [books, setBooks] = useState<Book[]>([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const latestRequestId = useRef(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const [deleteCandidateBook, setDeleteCandidateBook] = useState<Book | null>(null);
  const [isAttachedToHero, setIsAttachedToHero] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [categoriesData, slidesData] = await Promise.all([
          adminApi.getCategories(),
          adminApi.getHeroSlides(),
        ]);
        setCategories(categoriesData || []);
        setHeroSlides(slidesData || []);
      } catch (err) {
        console.error('Ошибка при загрузке начальных данных:', err);
      }
    };
    fetchInitialData();
  }, []);

  const fetchBooks = useCallback(async () => {
    const requestId = ++latestRequestId.current;
    setLoading(true);
    try {
      const params: GetBooksParams = {
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      if (selectedCategory !== 'all') {
        params.category_id = selectedCategory;
      }

      const { items, total } = await adminApi.getBooksPaginated(params);

      if (requestId === latestRequestId.current) {
        setBooks(items);
        setTotalBooks(total);
      }
    } catch (err) {
      console.error('Ошибка при загрузке книг:', err);
      if (requestId === latestRequestId.current) {
        setBooks([]);
        setTotalBooks(0);
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setLoading(false);
      }
    }
  }, [currentPage, debouncedSearch, selectedCategory]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleOpenDeleteModal = (book: Book) => {
    const isLinked = heroSlides.some((slide: any) => {
      if (slide.book_id === book.id || slide.book?.id === book.id) return true;
      if (Array.isArray(slide.books)) {
        return slide.books.some((item: any) => {
          const bId = item.book_id || item.book?.id || item.id;
          return bId === book.id;
        });
      }
      return false;
    });

    setIsAttachedToHero(isLinked);
    setDeleteCandidateBook(book);
  };

  const confirmDeleteBook = async () => {
    if (!deleteCandidateBook) return;

    setIsDeleting(true);
    try {
      await adminApi.deleteBook(deleteCandidateBook.id);
      setDeleteCandidateBook(null);
      if (books.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        await fetchBooks();
      }
    } catch (err: any) {
      console.error('Ошибка удаления книги:', err);
      alert(err.message || text.deleteError);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingBook(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (book: Book) => {
    setEditingBook(book);
    setIsModalOpen(true);
  };

  const totalPages = Math.ceil(totalBooks / PAGE_SIZE) || 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentBooks = books;

  const getPaginationRange = () => {
    const delta = 1;
    const range: (number | string)[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{text.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{text.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchBooks}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium px-3 py-2 rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin cursor-pointer' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-600/40 hover:bg-emerald-50/60 text-slate-700 hover:text-emerald-700 font-semibold text-sm transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <FileSpreadsheet size={16} />
            {text.exportBtn}
          </button>
          <button
            onClick={handleOpenAdd}
            className="inline-flex cursor-pointer items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus size={16} />
            {text.addBtn}
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={text.searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full cursor-pointer sm:w-56 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 bg-white"
        >
          <option value="all">{text.allCategories}</option>
          {categories.map((cat) => (
            <option key={cat.id} className="cursor-pointer" value={cat.id}>
              {getLocalizedText(cat.name, lang)}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 bg-slate-100 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : currentBooks.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            {search || selectedCategory !== 'all' ? text.emptySearch : text.emptyData}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200/80 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-6">{text.colBook}</th>
                    <th className="py-3 px-6">{text.colCategory}</th>
                    <th className="py-3 px-6">{text.colPages}</th>
                    <th className="py-3 px-6">{text.colPdf}</th>
                    <th className="py-3 px-6 text-right">{text.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {currentBooks.map((book) => (
                    <tr key={book.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6 font-medium text-slate-900">
                        <div className="flex items-center gap-3">
                          {book.cover_url ? (
                            <img
                              src={book.cover_url}
                              alt=""
                              className="w-10 h-14 object-cover rounded shadow-sm border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-14 bg-slate-100 border border-slate-200 rounded flex items-center justify-center shrink-0 text-slate-400">
                              <BookOpen size={18} />
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 line-clamp-1">
                              {getLocalizedText(book.title, lang)}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {getLocalizedText(book.author, lang)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-600">
                        <span className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 font-medium">
                          {getLocalizedText(book.category?.name, lang) || '—'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs font-mono text-slate-500">
                        {(book as any).pages_count || book.page_count || '—'}
                      </td>
                      <td className="py-4 px-6">
                        {book.file_url ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded">
                            <FileText size={12} /> {text.pdfAvailable}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">{text.pdfMissing}</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(book)}
                            className="text-slate-400 cursor-pointer hover:text-blue-600 p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleOpenDeleteModal(book)}
                            className="text-slate-400 cursor-pointer hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalBooks > PAGE_SIZE && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-slate-500 font-medium">
                  {pagT.showing} <span className="font-semibold text-slate-700">{startIndex + 1}</span>–
                  <span className="font-semibold text-slate-700">
                    {Math.min(startIndex + PAGE_SIZE, totalBooks)}
                  </span>{' '}
                  {pagT.of} <span className="font-semibold text-slate-700">{totalBooks}</span> {pagT.books}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-white transition-colors shadow-sm"
                  >
                    <ChevronLeft size={14} />
                    <span>{pagT.prev}</span>
                  </button>

                  <div className="flex items-center gap-1 px-1">
                    {getPaginationRange().map((page, idx) => {
                      if (page === '...') {
                        return (
                          <span key={`dots-${idx}`} className="px-2 py-1 text-xs text-slate-400 select-none">
                            ...
                          </span>
                        );
                      }

                      const isCurrent = page === currentPage;
                      return (
                        <button
                          key={`page-${page}`}
                          onClick={() => setCurrentPage(Number(page))}
                          className={`w-8 h-8 flex cursor-pointer items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                            isCurrent
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-white transition-colors shadow-sm"
                  >
                    <span>{pagT.next}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <BookModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={async (data: BookPayload) => {
          if (editingBook) {
            const updated = await adminApi.updateBook(editingBook.id, data);
            setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
          } else {
            const created = await adminApi.createBook(data);
            setBooks((prev) => [created, ...prev]);
            setCurrentPage(1);
          }
          fetchBooks();
        }}
        lang={lang}
        categories={categories}
        initialData={editingBook}
      />

      <ExportBooksModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        categories={categories}
        initialCategory={selectedCategory}
        searchQuery={debouncedSearch}
      />

      {deleteCandidateBook !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                isAttachedToHero ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
              }`}
            >
              <AlertTriangle size={24} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{deleteT.title}</h3>
              <p className="text-sm text-slate-500 mt-2">
                {isAttachedToHero ? deleteT.cannotDeleteText : deleteT.confirmText}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              {isAttachedToHero ? (
                <button
                  type="button"
                  onClick={() => setDeleteCandidateBook(null)}
                  className="px-5 py-2 text-sm cursor-pointer font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors min-w-[100px]"
                >
                  {deleteT.closeBtn}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setDeleteCandidateBook(null)}
                    disabled={isDeleting}
                    className="px-4 py-2 text-sm cursor-pointer font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors min-w-[100px]"
                  >
                    {deleteT.cancelBtn}
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteBook}
                    disabled={isDeleting}
                    className="px-4 py-2 text-sm cursor-pointer font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm min-w-[100px] flex items-center justify-center gap-2"
                  >
                    {isDeleting ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      deleteT.deleteBtn
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}