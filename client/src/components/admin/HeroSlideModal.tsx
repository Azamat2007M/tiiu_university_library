'use client';

import { useState, useEffect } from 'react';
import { X, BookOpen, Check, Loader2, Upload, Link as LinkIcon, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CreateHeroSlidePayload, HeroSlide } from '@/types/admin';
import { Book } from '@/types/book';
import { Category } from '@/types/category';
import { getLocalizedText } from '@/lib/utils';
import { adminApi } from '@/services/admin';
import { useDebounce } from '@/hooks/useDebounce';

interface HeroSlideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateHeroSlidePayload) => Promise<void>;
  initialData?: HeroSlide | null;
  lang: 'ru' | 'uz' | 'en';
  dict: any;
  categories: Category[];
}

export function HeroSlideModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  lang,
  dict,
  categories,
}: HeroSlideModalProps) {
  const t = dict.adminHero.modal;

  const [activeTab, setActiveTab] = useState<'ru' | 'uz' | 'en'>('ru');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [bgInputMode, setBgInputMode] = useState<'file' | 'url'>('file');

  const [bookSearch, setBookSearch] = useState('');
  const debouncedSearch = useDebounce(bookSearch, 400);
  const [foundBooks, setFoundBooks] = useState<Book[]>([]);
  const [selectedBooksObjects, setSelectedBooksObjects] = useState<Book[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(false);

  const [formData, setFormData] = useState<CreateHeroSlidePayload>({
    category_key: '',
    badge_ru: '',
    badge_uz: '',
    badge_en: '',
    title_ru: '',
    title_uz: '',
    title_en: '',
    description_ru: '',
    description_uz: '',
    description_en: '',
    bg_image_url: '',
    order_index: 0,
    book_ids: [],
  });

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    const fetchBooks = async () => {
      setIsLoadingBooks(true);
      try {
        const queryTerm = debouncedSearch.trim();
        const params: any = { limit: 10 };
        if (queryTerm) {
          params.search = queryTerm;
          params.q = queryTerm;
          params.query = queryTerm;
        }

        const response: any = await adminApi.getBooks(params);

        if (!isCancelled) {
          let booksArray: Book[] = Array.isArray(response)
            ? response
            : response?.items || response?.data || [];

          if (queryTerm) {
            const lowerQuery = queryTerm.toLowerCase();
            booksArray = booksArray.filter((book) => {
              const titleRu = (typeof book.title === 'string' ? book.title : book.title?.ru) || '';
              const titleUz = (typeof book.title === 'object' ? book.title?.uz : '') || '';
              const titleEn = (typeof book.title === 'object' ? book.title?.en : '') || '';
              const authorRu = (typeof book.author === 'string' ? book.author : book.author?.ru) || '';

              return (
                titleRu.toLowerCase().includes(lowerQuery) ||
                titleUz.toLowerCase().includes(lowerQuery) ||
                titleEn.toLowerCase().includes(lowerQuery) ||
                authorRu.toLowerCase().includes(lowerQuery)
              );
            });
          }

          setFoundBooks(booksArray.slice(0, 10));
        }
      } catch (err) {
        console.error('Error fetching books:', err);
        if (!isCancelled) setFoundBooks([]);
      } finally {
        if (!isCancelled) setIsLoadingBooks(false);
      }
    };

    fetchBooks();

    return () => {
      isCancelled = true;
    };
  }, [debouncedSearch, isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const linkedBooks = initialData.books
          ? initialData.books.map((b: any) => b.book || b).filter(Boolean)
          : [];
        const linkedIds = linkedBooks.map((b: any) => b.id);

        setSelectedBooksObjects(linkedBooks as Book[]);
        setFormData({
          category_key: initialData.category_key || categories[0]?.slug || categories[0]?.id.toString() || 'fiction',
          badge_ru: initialData.badge_ru || '',
          badge_uz: initialData.badge_uz || '',
          badge_en: initialData.badge_en || '',
          title_ru: initialData.title_ru || '',
          title_uz: initialData.title_uz || '',
          title_en: initialData.title_en || '',
          description_ru: initialData.description_ru || '',
          description_uz: initialData.description_uz || '',
          description_en: initialData.description_en || '',
          bg_image_url: initialData.bg_image_url || '',
          order_index: initialData.order_index || 0,
          book_ids: linkedIds,
        });
      } else {
        setSelectedBooksObjects([]);
        setFormData({
          category_key: categories[0]?.slug || categories[0]?.id.toString() || 'fiction',
          badge_ru: '',
          badge_uz: '',
          badge_en: '',
          title_ru: '',
          title_uz: '',
          title_en: '',
          description_ru: '',
          description_uz: '',
          description_en: '',
          bg_image_url: '',
          order_index: 0,
          book_ids: [],
        });
      }
      setBookSearch('');
      setActiveTab(lang);
    }
  }, [isOpen, initialData, categories, lang]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBg(true);
    try {
      const data = new FormData();
      data.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: data,
      });

      if (!res.ok) throw new Error('Failed to upload image');

      const result = await res.json();
      setFormData((prev) => ({ ...prev, bg_image_url: result.url }));
      toast.success(t.toastImageSuccess);
    } catch (err: any) {
      toast.error(err.message || t.errGeneral);
    } finally {
      setIsUploadingBg(false);
    }
  };

  const toggleBook = (book: Book) => {
    const exists = formData.book_ids.includes(book.id);

    if (exists) {
      setFormData((prev) => ({
        ...prev,
        book_ids: prev.book_ids.filter((id) => id !== book.id),
      }));
      setSelectedBooksObjects((prev) => prev.filter((b) => b.id !== book.id));
    } else {
      if (formData.book_ids.length >= 3) {
        toast.warning(t.toastMaxBooksTitle, {
          description: t.toastMaxBooksDesc,
        });
        return;
      }
      setFormData((prev) => ({
        ...prev,
        book_ids: [...prev.book_ids, book.id],
      }));
      setSelectedBooksObjects((prev) => [...prev, book]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title_ru && !formData.title_uz && !formData.title_en) {
      toast.error(t.toastTitleRequired, {
        description: t.toastTitleRequiredDesc,
      });
      return;
    }

    if (!formData.bg_image_url) {
      toast.error(t.toastBgRequired, {
        description: t.toastBgRequiredDesc,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      toast.success(t.toastSaveSuccess);
      onClose();
    } catch (err: any) {
      toast.error(t.toastSaveError, {
        description: err.message || t.errGeneral,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-lg">
            {initialData ? t.titleEdit : t.titleAdd}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                {t.categoryKey}
              </label>
              <select
                value={formData.category_key}
                onChange={(e) => setFormData({ ...formData, category_key: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug || c.id}>
                    {getLocalizedText(c.name, lang)} ({c.slug || c.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                {t.sortOrder}
              </label>
              <input
                type="number"
                value={formData.order_index}
                onChange={(e) => setFormData({ ...formData, order_index: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase">
                {t.bgImage}
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setBgInputMode('file')}
                  className={`px-2 py-0.5 rounded ${bgInputMode === 'file' ? 'bg-blue-100 text-blue-700 font-medium' : 'text-slate-500'}`}
                >
                  {t.uploadBg}
                </button>
                <button
                  type="button"
                  onClick={() => setBgInputMode('url')}
                  className={`px-2 py-0.5 rounded ${bgInputMode === 'url' ? 'bg-blue-100 text-blue-700 font-medium' : 'text-slate-500'}`}
                >
                  {t.insertUrl}
                </button>
              </div>
            </div>

            {bgInputMode === 'file' ? (
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-50/30 transition-all text-xs font-medium text-slate-600">
                  {isUploadingBg ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-blue-600" />
                      <span>{t.uploading}</span>
                    </>
                  ) : (
                    <>
                      <Upload size={16} className="text-slate-400" />
                      <span>{t.uploadToR2}</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={isUploadingBg}
                  />
                </label>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.bg_image_url}
                  onChange={(e) => setFormData({ ...formData, bg_image_url: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <LinkIcon size={16} className="absolute left-3 top-2.5 text-slate-400" />
              </div>
            )}

            {formData.bg_image_url && (
              <div className="mt-2 relative h-24 rounded-lg overflow-hidden border border-slate-200 group">
                <img src={formData.bg_image_url} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, bg_image_url: '' });
                      toast.info(t.toastImageDeleted);
                    }}
                    className="text-white text-xs bg-red-600 px-2 py-1 rounded shadow cursor-pointer"
                  >
                    {t.deleteImage}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex border-b border-slate-200 mb-3">
              {(['ru', 'uz', 'en'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-xs font-semibold uppercase border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab === 'ru' ? t.tabRu : tab === 'uz' ? t.tabUz : t.tabEn}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t.badgeLabel} ({activeTab.toUpperCase()})
                </label>
                <input
                  type="text"
                  placeholder={t.badgePlaceholder}
                  value={(formData as any)[`badge_${activeTab}`]}
                  onChange={(e) =>
                    setFormData({ ...formData, [`badge_${activeTab}`]: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t.titleLabel} ({activeTab.toUpperCase()})
                </label>
                <input
                  type="text"
                  placeholder={t.titlePlaceholder}
                  value={(formData as any)[`title_${activeTab}`]}
                  onChange={(e) =>
                    setFormData({ ...formData, [`title_${activeTab}`]: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t.descLabel} ({activeTab.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  placeholder={t.descPlaceholder}
                  value={(formData as any)[`description_${activeTab}`]}
                  onChange={(e) =>
                    setFormData({ ...formData, [`description_${activeTab}`]: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 uppercase">
                {t.attachedBooks} ({formData.book_ids.length}/3)
              </label>
            </div>

            {selectedBooksObjects.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3 p-2 bg-blue-50/50 rounded-xl border border-blue-100">
                {selectedBooksObjects.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-blue-200 text-xs shadow-2xs"
                  >
                    <span className="font-medium text-blue-900">
                      {getLocalizedText(book.title, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBook(book)}
                      className="text-slate-400 hover:text-red-500 ml-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="relative mb-2">
              <input
                type="text"
                placeholder={t.searchServerBooks}
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              {isLoadingBooks && (
                <Loader2 size={14} className="absolute right-3 top-2.5 animate-spin text-blue-600" />
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-2 max-h-56 overflow-y-auto space-y-1 bg-slate-50/50">
              {isLoadingBooks && foundBooks.length === 0 ? (
                <div className="text-xs text-center py-6 text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 size={14} className="animate-spin" />
                  <span>{t.searchingBooks}</span>
                </div>
              ) : foundBooks.length === 0 ? (
                <div className="text-xs text-center py-6 text-slate-400">
                  {bookSearch ? t.noBooksFound : t.emptyBooksList}
                </div>
              ) : (
                foundBooks.map((book) => {
                  const isSelected = formData.book_ids.includes(book.id);
                  const coverUrl = (book as any).cover_url || (book as any).cover_image_url;
                  return (
                    <div
                      key={book.id}
                      onClick={() => toggleBook(book)}
                      className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50 text-blue-900 font-medium border border-blue-200'
                          : 'hover:bg-white text-slate-700 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt=""
                            className="w-6 h-8 object-cover rounded shadow-xs"
                          />
                        ) : (
                          <div className="w-6 h-8 bg-slate-200 rounded flex items-center justify-center text-slate-400">
                            <BookOpen size={12} />
                          </div>
                        )}
                        <div>
                          <div>{getLocalizedText(book.title, lang)}</div>
                          <div className="text-[10px] text-slate-400">
                            ID: {book.id} • {getLocalizedText(book.author, lang)}
                          </div>
                        </div>
                      </div>
                      {isSelected && <Check size={16} className="text-blue-600 shrink-0" />}
                    </div>
                  );
                })
              )}
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              {t.booksLimitHint}
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingBg}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {isSubmitting ? t.saving : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}