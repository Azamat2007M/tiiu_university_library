'use client';

import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { adminApi, getLocalizedText } from '@/services/admin';
import { useLanguage } from '@/context/LanguageContext';
import { Category } from '@/types/category';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  category?: Category | null; // Если передана категория — включается режим редактирования
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function CategoryModal({ isOpen, onClose, onSuccess, category }: CategoryModalProps) {
  const { t } = useLanguage();
  const modalText = t.adminCategories.modal;

  const [slug, setSlug] = useState('');
  const [nameRu, setNameRu] = useState('');
  const [nameUz, setNameUz] = useState('');
  const [nameEn, setNameEn] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEditMode = Boolean(category);

  // Заполняем поля при открытии на редактирование или сбрасываем при создании
  useEffect(() => {
    if (category) {
      setSlug(category.slug || '');
      if (typeof category.name === 'object' && category.name !== null) {
        setNameRu(category.name.ru || '');
        setNameUz(category.name.uz || '');
        setNameEn(category.name.en || '');
      } else if (typeof category.name === 'string') {
        setNameRu(category.name);
        setNameUz(category.name);
        setNameEn(category.name);
      }
    } else {
      setSlug('');
      setNameRu('');
      setNameUz('');
      setNameEn('');
    }
    setError('');
  }, [category, isOpen]);

  if (!isOpen) return null;

  const handleEnNameChange = (val: string) => {
    setNameEn(val);
    // Автоматически генерируем slug только в режиме создания
    if (!isEditMode) {
      setSlug(generateSlug(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!slug.trim()) {
      setError(modalText.errSlug);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        slug: slug.trim(),
        name: {
          ru: nameRu.trim(),
          uz: (nameUz || nameEn || nameRu).trim(),
          en: nameEn.trim(),
        },
      };

      if (isEditMode && category) {
        await adminApi.updateCategory(category.id, payload);
      } else {
        await adminApi.createCategory(payload);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || modalText.errGeneral);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">
            {isEditMode ? modalText.editTitle || 'Редактировать категорию' : modalText.createTitle || 'Добавить категорию'}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs">
              {error}
            </div>
          )}

          {/* English Name */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {modalText.nameEnLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => handleEnNameChange(e.target.value)}
              placeholder="Fiction & Literature"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {modalText.slugLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="fiction-literature"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {modalText.nameRuLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={nameRu}
              onChange={(e) => setNameRu(e.target.value)}
              placeholder="Художественная литература"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {modalText.nameUzLabel}
            </label>
            <input
              type="text"
              value={nameUz}
              onChange={(e) => setNameUz(e.target.value)}
              placeholder="Badiiy adabiyot"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
            >
              {modalText.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 shadow-sm"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? modalText.saving : isEditMode ? 'Сохранить' : modalText.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Экспортируем под обоими именами для обратной совместимости
export const CreateCategoryModal = CategoryModal;