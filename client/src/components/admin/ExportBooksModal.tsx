'use client';

import { useEffect, useState } from 'react';
import { FileSpreadsheet, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { adminApi, getLocalizedText, GetBooksParams } from '@/services/admin';
import { Book } from '@/types/book';
import { Category } from '@/types/category';
import { useLanguage } from '@/context/LanguageContext';

interface ExportBooksModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  initialCategory: string;
  searchQuery: string;
}

function getExactLangText(
  value: { ru?: string; uz?: string; en?: string } | string | undefined | null,
  lang: 'ru' | 'uz' | 'en'
): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || '';
}

export function ExportBooksModal({
  isOpen,
  onClose,
  categories,
  initialCategory,
  searchQuery,
}: ExportBooksModalProps) {
  const { lang, t } = useLanguage();
  const currentLang = (lang as 'ru' | 'uz' | 'en') || 'ru';
  const modalT = t.adminBooks.exportModal;

  const [exportCategory, setExportCategory] = useState<string>(initialCategory);
  const [exportLangMode, setExportLangMode] = useState<'current' | 'all'>('current');
  const [exportCount, setExportCount] = useState<number | null>(null);
  const [countLoading, setCountLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setExportCategory(initialCategory);
      setExportLangMode('current');
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const fetchCount = async () => {
      setCountLoading(true);
      try {
        const params: GetBooksParams = { skip: 0, limit: 1 };
        if (exportCategory !== 'all') {
          params.category_id = exportCategory;
        }
        if (searchQuery.trim()) {
          params.search = searchQuery.trim();
        }
        const { total } = await adminApi.getBooksPaginated(params);
        if (!cancelled) {
          setExportCount(total);
        }
      } catch {
        if (!cancelled) {
          setExportCount(0);
        }
      } finally {
        if (!cancelled) {
          setCountLoading(false);
        }
      }
    };

    fetchCount();
    return () => {
      cancelled = true;
    };
  }, [isOpen, exportCategory, searchQuery]);

  if (!isOpen) return null;

  const selectedCategoryObj = categories.find((c) => c.id.toString() === exportCategory);
  const selectedCategoryLabel =
    exportCategory === 'all'
      ? t.adminBooks.allCategories
      : getLocalizedText(selectedCategoryObj?.name, currentLang);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const limit = Math.max(exportCount || 0, 10000);
      const params: GetBooksParams = { skip: 0, limit };
      if (exportCategory !== 'all') {
        params.category_id = exportCategory;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const { items } = await adminApi.getBooksPaginated(params);

      if (!items.length) {
        toast.warning(modalT.empty);
        return;
      }

      const rows = items.map((book: Book, index: number) => {
        const catName =
          getLocalizedText(book.category?.name, currentLang) ||
          getLocalizedText(
            categories.find((c) => c.id === book.category_id)?.name,
            currentLang
          ) ||
          '—';

        if (exportLangMode === 'all') {
          return {
            '№': index + 1,
            'Nomi (UZ)': getExactLangText(book.title, 'uz'),
            'Muallif (UZ)': getExactLangText(book.author, 'uz'),
            'Название (RU)': getExactLangText(book.title, 'ru'),
            'Автор (RU)': getExactLangText(book.author, 'ru'),
            'Title (EN)': getExactLangText(book.title, 'en'),
            'Author (EN)': getExactLangText(book.author, 'en'),
            [modalT.colCategory]: catName,
          };
        }

        return {
          '№': index + 1,
          [modalT.colTitle]: getLocalizedText(book.title, currentLang),
          [modalT.colAuthor]: getLocalizedText(book.author, currentLang),
          [modalT.colCategory]: catName,
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      worksheet['!cols'] =
        exportLangMode === 'all'
          ? [
              { wch: 6 },
              { wch: 40 },
              { wch: 28 },
              { wch: 40 },
              { wch: 28 },
              { wch: 40 },
              { wch: 28 },
              { wch: 30 },
            ]
          : [{ wch: 6 }, { wch: 48 }, { wch: 32 }, { wch: 30 }];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Books');

      const today = new Date().toISOString().slice(0, 10);
      const slug =
        exportCategory === 'all'
          ? 'all'
          : (selectedCategoryObj?.slug || exportCategory).replace(/[^a-zA-Z0-9_-]/g, '-');
      const filename = `books_${slug}_${today}.xlsx`;

      XLSX.writeFile(workbook, filename);
      onClose();
    } catch (err) {
      console.error('Excel export error:', err);
      toast.error(modalT.empty);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/70">
              <FileSpreadsheet size={18} />
            </div>
            <h3 className="font-bold text-slate-900 text-base">{modalT.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-500">{modalT.subtitle}</p>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              {modalT.categoryLabel}
            </label>
            <select
              value={exportCategory}
              onChange={(e) => setExportCategory(e.target.value)}
              className="w-full cursor-pointer px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-800 bg-white"
            >
              <option value="all">{t.adminBooks.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getLocalizedText(cat.name, currentLang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              {modalT.langLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExportLangMode('current')}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-left ${
                  exportLangMode === 'current'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {modalT.langCurrent}
              </button>
              <button
                type="button"
                onClick={() => setExportLangMode('all')}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-left ${
                  exportLangMode === 'all'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {modalT.langAll}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <span className="font-medium">{modalT.countLabel}</span>{' '}
              <span className="text-slate-400">({selectedCategoryLabel})</span>
            </div>
            <div className="text-sm font-bold text-slate-900">
              {countLoading ? (
                <Loader2 size={16} className="animate-spin text-emerald-600" />
              ) : (
                exportCount ?? 0
              )}
            </div>
          </div>

          {!countLoading && exportCount === 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
              {modalT.empty}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={downloading}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              {modalT.cancel}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || countLoading || exportCount === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <FileSpreadsheet size={16} />
              )}
              <span>{downloading ? modalT.downloading : modalT.download}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
