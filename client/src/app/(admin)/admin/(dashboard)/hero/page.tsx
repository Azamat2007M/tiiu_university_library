'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw, Layout, Layers, Pencil, AlertTriangle } from 'lucide-react';
import { adminApi } from '@/services/admin';
import { getLocalizedText } from '@/lib/utils';
import { HeroSlide } from '@/types/admin';
import { Category } from '@/types/category';
import { useLanguage } from '@/context/LanguageContext';
import { HeroSlideModal } from '@/components/admin/HeroSlideModal';
import { ru } from '@/dictionaries/ru';
import { en } from '@/dictionaries/en';
import { uz } from '@/dictionaries/uz';

const dictionaries = { ru, en, uz };

const deleteModalTranslations = {
  ru: {
    title: 'Удаление слайда',
    confirmText: 'Вы уверены, что хотите удалить этот слайд?',
    cancelBtn: 'Отмена',
    deleteBtn: 'Удалить',
  },
  uz: {
    title: 'Slaydni o‘chirish',
    confirmText: 'Ushbu slaydni o‘chirishga ishonchingiz komilmi?',
    cancelBtn: 'Bekor qilish',
    deleteBtn: 'O‘chirish',
  },
  en: {
    title: 'Delete Slide',
    confirmText: 'Are you sure you want to delete this slide?',
    cancelBtn: 'Cancel',
    deleteBtn: 'Delete',
  },
};

export default function HeroSlidesPage() {
  const { lang = 'ru' } = useLanguage();
  const currentLang = (lang as 'ru' | 'uz' | 'en') || 'ru';
  const dict = dictionaries[currentLang] || ru;
  const t = dict.adminHero;
  const deleteT = deleteModalTranslations[currentLang] || deleteModalTranslations.ru;

  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Состояния для редактирования и создания
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);

  // Состояния для удаления
  const [deleteCandidateId, setDeleteCandidateId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [slidesData, categoriesData] = await Promise.all([
        adminApi.getHeroSlides(),
        adminApi.getCategories(),
      ]);
      setSlides(slidesData);
      setCategories(categoriesData);
    } catch (err) {
      console.error('Ошибка загрузки Hero-слайдов:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingSlide(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (slide: HeroSlide) => {
    setEditingSlide(slide);
    setIsModalOpen(true);
  };

  const handleSaveSlide = async (formData: any) => {
    if (editingSlide) {
      await adminApi.updateHeroSlide(editingSlide.id, formData);
    } else {
      await adminApi.createHeroSlide(formData);
    }
    loadData();
  };

  const confirmDeleteSlide = async () => {
    if (!deleteCandidateId) return;

    setIsDeleting(true);
    try {
      await adminApi.deleteHeroSlide(deleteCandidateId);
      setSlides((prev) => prev.filter((s) => s.id !== deleteCandidateId));
      setDeleteCandidateId(null);
    } catch (err: any) {
      console.error('Ошибка удаления слайда:', err);
      alert(err.message || t.deleteError);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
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
            {t.addBtn}
          </button>
        </div>
      </div>

      {/* Список слайдов */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : slides.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm">
          <Layout size={40} className="mx-auto text-slate-300 mb-3" />
          <h3 className="text-slate-700 font-semibold text-base">{t.emptyData}</h3>
          <p className="text-slate-400 text-sm mt-1">{t.emptySub}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {slides.map((slide) => {
            const badge = slide[`badge_${currentLang}`] || slide.badge_ru || slide.badge_uz;
            const title = slide[`title_${currentLang}`] || slide.title_ru || slide.title_uz;
            const description =
              slide[`description_${currentLang}`] || slide.description_ru || slide.description_uz;

            return (
              <div
                key={slide.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between group hover:border-slate-300 transition-all"
              >
                <div
                  className="relative h-48 bg-cover bg-center p-6 flex flex-col justify-between text-white"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.8)), url(${slide.bg_image_url})`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    {badge ? (
                      <span className="bg-blue-600/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase">
                        {badge}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="bg-black/40 backdrop-blur-md text-[11px] font-mono px-2 py-0.5 rounded text-slate-200">
                      {t.order}: {slide.order_index}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold line-clamp-1">{title}</h3>
                    <p className="text-xs text-slate-200 mt-1 line-clamp-2">{description}</p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Layers size={13} />
                      {t.linkedBooks} ({slide.books?.length || 0}) • Key: {slide.category_key}
                    </div>

                    {slide.books && slide.books.length > 0 ? (
                      <div className="flex items-center gap-3 overflow-x-auto py-1">
                        {slide.books.map((item) => {
                          const bookObj = item.book || item;
                          return (
                            <div
                              key={item.id}
                              className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200 shrink-0 w-44 shadow-2xs"
                            >
                              {bookObj?.cover_url || bookObj?.cover_image_url ? (
                                <img
                                  src={bookObj.cover_url || bookObj.cover_image_url}
                                  alt=""
                                  className="w-8 h-11 object-cover rounded shadow-xs shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-11 bg-slate-100 rounded flex items-center justify-center text-slate-400 shrink-0">
                                  <Layout size={14} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-800 truncate">
                                  {getLocalizedText(bookObj?.title, currentLang)}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {getLocalizedText(bookObj?.author, currentLang)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 italic py-2">
                        {t.noBooks}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60">
                    <button
                      onClick={() => handleOpenEditModal(slide)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors shadow-2xs"
                    >
                      <Pencil size={14} className="text-slate-500" />
                      {t.editBtn}
                    </button>
                    <button
                      onClick={() => setDeleteCandidateId(slide.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors shadow-2xs"
                    >
                      <Trash2 size={14} />
                      {t.deleteBtn}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Модальное окно */}
      <HeroSlideModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveSlide}
        initialData={editingSlide}
        lang={currentLang}
        dict={dict}
        categories={categories}
      />

      {/* Модальное окно удаления */}
      {deleteCandidateId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{deleteT.title}</h3>
              <p className="text-sm text-slate-500 mt-2">{deleteT.confirmText}</p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCandidateId(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors min-w-[100px]"
              >
                {deleteT.cancelBtn}
              </button>
              <button
                type="button"
                onClick={confirmDeleteSlide}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm min-w-[100px] flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  deleteT.deleteBtn
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}