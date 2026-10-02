'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, Search, RefreshCw, Bookmark, AlertTriangle, X } from 'lucide-react';
import { adminApi, getLocalizedText } from '@/services/admin';
import { Category } from '@/types/category';
import { CategoryModal } from '@/components/admin/CategoryModal';
import { useLanguage } from '@/context/LanguageContext';
import { useDebounce } from '@/hooks/useDebounce'; // Импортируем хук

export default function CategoriesPage() {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Применяем useDebounce с задержкой 400 мс (можно указать любое значение, например 500)
  const debouncedSearch = useDebounce(search, 400);

  // Состояния для модалки создания/редактирования
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  // Состояния для удаления
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleteModalState, setDeleteModalState] = useState<'none' | 'confirm' | 'error'>('none');
  const [isDeleting, setIsDeleting] = useState(false);

  const text = t.adminCategories;

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Ошибка загрузки категорий:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleOpenCreateModal = () => {
    setSelectedCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (category: Category) => {
    setSelectedCategory(category);
    setIsModalOpen(true);
  };

  const openDeleteModal = async (category: Category) => {
    setCategoryToDelete(category);
    try {
      const books = await adminApi.getBooks();
      const hasBooks = books.some((book: any) => book.category_id === category.id || book.categoryId === category.id);
      
      if (hasBooks) {
        setDeleteModalState('error');
      } else {
        setDeleteModalState('confirm');
      }
    } catch (err) {
      setDeleteModalState('confirm');
    }
  };

  const closeDeleteModal = () => {
    setDeleteModalState('none');
    setCategoryToDelete(null);
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;

    setIsDeleting(true);
    setDeletingId(categoryToDelete.id);
    try {
      await adminApi.deleteCategory(categoryToDelete.id);
      setCategories((prev) => prev.filter((c) => c.id !== categoryToDelete.id));
      closeDeleteModal();
    } catch (err: any) {
      if (err.message === 'HAS_LINKED_BOOKS' || err.response?.data?.detail === 'HAS_LINKED_BOOKS') {
        setDeleteModalState('error');
      } else {
        alert(err.message || text.deleteError);
        closeDeleteModal();
      }
    } finally {
      setIsDeleting(false);
      setDeletingId(null);
    }
  };

  // Фильтрация теперь использует debouncedSearch вместо search
  const filteredCategories = categories.filter((cat) => {
    const nameText = getLocalizedText(cat.name, lang).toLowerCase();
    const slugText = (cat.slug || '').toLowerCase();
    const query = debouncedSearch.toLowerCase();
    return nameText.includes(query) || slugText.includes(query);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{text.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{text.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadCategories}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium px-3 py-2 rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus size={16} />
            {text.addBtn}
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={text.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 bg-slate-100 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            {search ? text.emptySearch : text.emptyData}
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/80 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-6">ID</th>
                <th className="py-3 px-6">{text.colSlug}</th>
                <th className="py-3 px-6">{text.colName}</th>
                <th className="py-3 px-6 text-right">{text.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {filteredCategories.map((category) => (
                <tr key={category.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-6 text-xs text-slate-400 font-mono">#{category.id}</td>
                  <td className="py-4 px-6 text-xs font-mono text-slate-500">{category.slug}</td>
                  <td className="py-4 px-6 font-medium text-slate-900">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Bookmark size={14} />
                      </div>
                      <span>{getLocalizedText(category.name, lang)}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenEditModal(category)}
                        className="text-slate-400 hover:text-blue-600 p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => openDeleteModal(category)}
                        disabled={deletingId === category.id}
                        className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadCategories}
        category={selectedCategory}
      />

      {deleteModalState !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={closeDeleteModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X size={18} />
            </button>

            {deleteModalState === 'error' ? (
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{text.cannotDeleteTitle}</h3>
                  <p className="text-sm text-slate-500 mt-2">{text.cannotDeleteDesc}</p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={closeDeleteModal}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2 px-4 rounded-xl text-sm transition-colors"
                  >
                    {text.ok}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{text.confirmModalTitle}</h3>
                  <p className="text-sm text-slate-500 mt-2">{text.confirmModalDesc}</p>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={closeDeleteModal}
                    disabled={isDeleting}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 px-4 rounded-xl text-sm transition-colors disabled:opacity-50"
                  >
                    {text.cancel}
                  </button>
                  <button
                    onClick={confirmDelete}
                    disabled={isDeleting}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-xl text-sm transition-colors disabled:opacity-50"
                  >
                    {isDeleting ? text.modal.saving : text.confirm}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}