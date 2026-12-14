'use client';

import React, { useState, useEffect } from 'react';
import { Languages, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Book } from '../../types/book';
import { adminApi, getLocalizedText } from '../../services/admin';
import { useLanguage } from '../../context/LanguageContext';

interface CategoryItem {
  id: number | string;
  name: string | { ru?: string; uz?: string; en?: string };
}

export interface BookPayload {
  category_id: number;
  title: { ru: string; uz: string; en: string };
  author: { ru: string; uz: string; en: string };
  description: { ru: string; uz: string; en: string };
  cover_url: string | null;
  file_url: string;
  page_count: number;
  language: string;
}

interface BookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: BookPayload) => Promise<void>;
  onSuccess?: () => void;
  initialData?: Book | null;
  lang?: 'ru' | 'uz' | 'en';
  categories: CategoryItem[];
}

export function BookModal({
  isOpen,
  onClose,
  onSubmit,
  onSuccess,
  initialData,
  lang = 'uz',
  categories,
}: BookModalProps) {
  const { t } = useLanguage();
  const text = t.adminBooks.modal;

  const [activeLangTab, setActiveLangTab] = useState<'uz' | 'ru' | 'en'>('uz');

  const [titleRu, setTitleRu] = useState('');
  const [titleUz, setTitleUz] = useState('');
  const [titleEn, setTitleEn] = useState('');

  const [authorRu, setAuthorRu] = useState('');
  const [authorUz, setAuthorUz] = useState('');
  const [authorEn, setAuthorEn] = useState('');

  const [descRu, setDescRu] = useState('');
  const [descUz, setDescUz] = useState('');
  const [descEn, setDescEn] = useState('');

  const [categoryId, setCategoryId] = useState('');
  const [pageCount, setPageCount] = useState('0');
  const [language, setLanguage] = useState('uz');

  const [coverMode, setCoverMode] = useState<'upload' | 'url'>('upload');
  const [coverUrl, setCoverUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);

  const [fileMode, setFileMode] = useState<'upload' | 'url'>('upload');
  const [fileUrl, setFileUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  const [loading, setLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fileError, setFileError] = useState('');

  const MAX_BOOK_SIZE = 15 * 1024 * 1024;
  const MAX_COVER_SIZE = 3 * 1024 * 1024;

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setFileError('');
      setActiveLangTab('uz');

      if (initialData) {
        const tObj = initialData.title;
        const aObj = initialData.author;
        const dObj = initialData.description;

        setTitleRu(typeof tObj === 'object' && tObj ? tObj.ru || '' : typeof tObj === 'string' ? tObj : '');
        setTitleUz(typeof tObj === 'object' && tObj ? tObj.uz || '' : '');
        setTitleEn(typeof tObj === 'object' && tObj ? tObj.en || '' : '');

        setAuthorRu(typeof aObj === 'object' && aObj ? aObj.ru || '' : typeof aObj === 'string' ? aObj : '');
        setAuthorUz(typeof aObj === 'object' && aObj ? aObj.uz || '' : '');
        setAuthorEn(typeof aObj === 'object' && aObj ? aObj.en || '' : '');

        setDescRu(typeof dObj === 'object' && dObj ? dObj.ru || '' : typeof dObj === 'string' ? dObj : '');
        setDescUz(typeof dObj === 'object' && dObj ? dObj.uz || '' : '');
        setDescEn(typeof dObj === 'object' && dObj ? dObj.en || '' : '');

        setCategoryId(String(initialData.category_id || initialData.category?.id || ''));
        setPageCount(initialData.page_count ? String(initialData.page_count) : '0');
        setLanguage(initialData.language || 'uz');

        setCoverUrl(initialData.cover_url || '');
        setFileUrl(initialData.file_url || '');
      } else {
        resetForm();
      }
    }
  }, [initialData, isOpen]);

  const resetForm = () => {
    setTitleRu(''); setTitleUz(''); setTitleEn('');
    setAuthorRu(''); setAuthorUz(''); setAuthorEn('');
    setDescRu(''); setDescUz(''); setDescEn('');
    setCategoryId('');
    setPageCount('0');
    setLanguage('uz');
    setCoverUrl('');
    setFileUrl('');
    setErrorMsg('');
    setFileError('');
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: 'covers' | 'books',
    setUrl: (url: string) => void,
    setUploading: (loading: boolean) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = folder === 'covers' ? MAX_COVER_SIZE : MAX_BOOK_SIZE;
    const sizeErr = folder === 'covers' ? text.errCoverSize : text.errFileSize;

    if (file.size > maxSize) {
      e.target.value = '';
      setFileError(sizeErr);
      setErrorMsg(sizeErr);
      return;
    }

    setUploading(true);
    setErrorMsg('');
    setFileError('');

    try {
      const data = await adminApi.uploadFile(file, folder);
      if (data.url) {
        setUrl(data.url);
      }
    } catch (err: any) {
      e.target.value = '';
      setErrorMsg(err.message || text.errUpload || text.errGeneral);
    } finally {
      setUploading(false);
    }
  };

  const translateLabels = {
    ru: {
      btn: 'Автоперевод',
      loading: 'Перевод...',
      empty: 'Заполните хотя бы одно поле на текущем языке для перевода',
      success: 'Поля переведены на остальные языки',
      error: 'Не удалось выполнить автоперевод',
    },
    uz: {
      btn: 'Avto-tarjima',
      loading: 'Tarjima...',
      empty: 'Tarjima qiliş uçun joriy tilda kamida bitta maydonni töldiring',
      success: 'Maydonlar boşqa tillarga tarjima qilindi',
      error: 'Avto-tarjima qilişda xatolik yuz berdi',
    },
    en: {
      btn: 'Auto-translate',
      loading: 'Translating...',
      empty: 'Fill in at least one field in the current language to translate',
      success: 'Fields translated to the other languages',
      error: 'Failed to auto-translate fields',
    },
  }[lang] || {
    btn: 'Auto-translate',
    loading: 'Translating...',
    empty: 'Fill in at least one field in the current language to translate',
    success: 'Fields translated to the other languages',
    error: 'Failed to auto-translate fields',
  };

  const handleAutoTranslate = async () => {
    const currentTitle =
      activeLangTab === 'uz' ? titleUz : activeLangTab === 'ru' ? titleRu : titleEn;
    const currentAuthor =
      activeLangTab === 'uz' ? authorUz : activeLangTab === 'ru' ? authorRu : authorEn;
    const currentDesc =
      activeLangTab === 'uz' ? descUz : activeLangTab === 'ru' ? descRu : descEn;

    if (!currentTitle.trim() && !currentAuthor.trim() && !currentDesc.trim()) {
      setErrorMsg(translateLabels.empty);
      toast.warning(translateLabels.empty);
      return;
    }

    setTranslating(true);
    setErrorMsg('');

    try {
      const res = await adminApi.translateBookFields({
        source_lang: activeLangTab,
        title: currentTitle,
        author: currentAuthor,
        description: currentDesc,
      });

      if (currentTitle.trim()) {
        if (activeLangTab !== 'uz') setTitleUz(res.title.uz);
        if (activeLangTab !== 'ru') setTitleRu(res.title.ru);
        if (activeLangTab !== 'en') setTitleEn(res.title.en);
      }
      if (currentAuthor.trim()) {
        if (activeLangTab !== 'uz') setAuthorUz(res.author.uz);
        if (activeLangTab !== 'ru') setAuthorRu(res.author.ru);
        if (activeLangTab !== 'en') setAuthorEn(res.author.en);
      }
      if (currentDesc.trim()) {
        if (activeLangTab !== 'uz') setDescUz(res.description.uz);
        if (activeLangTab !== 'ru') setDescRu(res.description.ru);
        if (activeLangTab !== 'en') setDescEn(res.description.en);
      }

      toast.success(translateLabels.success);
    } catch (err: any) {
      const msg = err?.message || translateLabels.error;
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setTranslating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fileError) {
      setErrorMsg(fileError);
      return;
    }

    if (!titleUz.trim()) {
      setActiveLangTab('uz');
      setErrorMsg(text.errTitleUzRequired);
      return;
    }

    if (!authorUz.trim()) {
      setActiveLangTab('uz');
      setErrorMsg(text.errAuthorUzRequired);
      return;
    }

    if (!categoryId) {
      setErrorMsg(text.errCategoryRequired);
      return;
    }

    if (!fileUrl.trim()) {
      setErrorMsg(text.errFileRequired);
      return;
    }

    setLoading(true);

    const payload: BookPayload = {
      category_id: Number(categoryId),
      title: { ru: titleRu, uz: titleUz, en: titleEn },
      author: { ru: authorRu, uz: authorUz, en: authorEn },
      description: { ru: descRu, uz: descUz, en: descEn },
      cover_url: coverUrl || null,
      file_url: fileUrl,
      page_count: Number(pageCount) || 0,
      language: language,
    };

    try {
      if (onSubmit) {
        await onSubmit(payload);
      }
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(text.errGeneral);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-slate-800">
        <h2 className="text-xl font-bold mb-4 text-slate-900">
          {initialData ? text.titleEdit : text.titleAdd}
        </h2>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 mb-4 pb-1">
            <div className="flex">
              {(['uz', 'ru', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setActiveLangTab(l)}
                  className={`px-4 py-2 cursor-pointer font-medium text-sm border-b-2 -mb-[5px] transition-colors ${
                    activeLangTab === l
                      ? 'border-indigo-600 text-indigo-600 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {l === 'ru' ? text.tabRu : l === 'uz' ? text.tabUz : text.tabEn}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAutoTranslate}
              disabled={translating || loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {translating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Languages size={14} />
              )}
              <span>{translating ? translateLabels.loading : translateLabels.btn}</span>
            </button>
          </div>
          {activeLangTab === 'ru' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.titleRu}</label>
                <input
                  type="text"
                  value={titleRu}
                  onChange={(e) => setTitleRu(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.authorRu}</label>
                <input
                  type="text"
                  value={authorRu}
                  onChange={(e) => setAuthorRu(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.descriptionRu}</label>
                <textarea
                  rows={3}
                  value={descRu}
                  onChange={(e) => setDescRu(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
            </div>
          )}

          {activeLangTab === 'uz' && (
            <div className="space-y-3">
              <div>
                <label className="block cursor-pointer text-xs font-semibold text-slate-600 mb-1">{text.titleUz} *</label>
                <input
                  type="text"
                  value={titleUz}
                  onChange={(e) => setTitleUz(e.target.value)}
                  className="w-full px-3 cursor-pointer py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block cursor-pointer text-xs font-semibold text-slate-600 mb-1">{text.authorUz} *</label>
                <input
                  type="text"
                  value={authorUz}
                  onChange={(e) => setAuthorUz(e.target.value)}
                  className="w-full px-3 cursor-pointer py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block cursor-pointer text-xs font-semibold text-slate-600 mb-1">{text.descriptionUz}</label>
                <textarea
                  rows={3}
                  value={descUz}
                  onChange={(e) => setDescUz(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
            </div>
          )}

          {activeLangTab === 'en' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.titleEn}</label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.authorEn}</label>
                <input
                  type="text"
                  value={authorEn}
                  onChange={(e) => setAuthorEn(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{text.descriptionEn}</label>
                <textarea
                  rows={3}
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{text.category} *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full cursor-pointer px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
              >
                <option value="">{text.selectCategory}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getLocalizedText(cat.name, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{text.language}</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 cursor-pointer border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
              >
                <option value="uz">Özbekça</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{text.pages}</label>
              <input
                type="number"
                min="0"
                value={pageCount}
                onChange={(e) => setPageCount(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
          </div>

          <div className="border p-3 rounded-lg bg-slate-50 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700">{text.coverTitle}</label>
              <div className="text-xs space-x-2">
                <button
                  type="button"
                  onClick={() => setCoverMode('upload')}
                  className={`px-2 py-1 cursor-pointer rounded transition-colors ${coverMode === 'upload' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                >
                  {text.uploadFile}
                </button>
                <button
                  type="button"
                  onClick={() => setCoverMode('url')}
                  className={`px-2 py-1 cursor-pointer rounded transition-colors ${coverMode === 'url' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                >
                  {text.insertUrl}
                </button>
              </div>
            </div>

            {coverMode === 'upload' ? (
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => handleFileUpload(e, 'covers', setCoverUrl, setUploadingCover)}
                disabled={uploadingCover}
                className="w-full text-xs cursor-pointer text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            ) : (
              <input
                type="url"
                placeholder="https://..."
                value={coverUrl || ''}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full px-3 py-1.5 cursor-pointer border rounded text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            )}

            {uploadingCover && <p className="text-xs text-indigo-600 font-medium animate-pulse">{text.uploading}</p>}

            {coverUrl && (
              <div className="mt-2 flex items-center space-x-3">
                <img src={coverUrl} alt="Cover Preview" className="w-12 h-16 object-cover rounded border" />
                <span className="text-[10px] text-slate-500 truncate max-w-xs">{coverUrl}</span>
              </div>
            )}
          </div>

          <div className="border p-3 rounded-lg bg-slate-50 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700">{text.fileTitle} *</label>
              <div className="text-xs space-x-2">
                <button
                  type="button"
                  onClick={() => setFileMode('upload')}
                  className={`px-2 py-1 cursor-pointer rounded transition-colors ${fileMode === 'upload' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                >
                  {text.uploadFile}
                </button>
                <button
                  type="button"
                  onClick={() => { setFileMode('url'); setFileError(''); }}
                  className={`px-2 py-1 cursor-pointer rounded transition-colors ${fileMode === 'url' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                >
                  {text.insertUrl}
                </button>
              </div>
            </div>

            {fileMode === 'upload' ? (
              <>
                <input
                  type="file"
                  accept=".pdf,.epub"
                  onChange={(e) => handleFileUpload(e, 'books', setFileUrl, setUploadingFile)}
                  disabled={uploadingFile}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <p className="text-[11px] text-slate-500">{text.fileHint}</p>
              </>
            ) : (
              <input
                type="url"
                placeholder="https://..."
                value={fileUrl || ''}
                onChange={(e) => setFileUrl(e.target.value)}
                className="w-full px-3 py-1.5 border rounded text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            )}

            {uploadingFile && <p className="text-xs text-indigo-600 font-medium animate-pulse">{text.uploading}</p>}

            {fileUrl && (
              <div className="mt-1">
                <a href={fileUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 underline truncate block">
                  📄 {fileUrl}
                </a>
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 cursor-pointer border rounded-lg text-slate-600 hover:bg-slate-100 transition-colors text-sm font-medium"
            >
              {text.cancel}
            </button>
            <button
              type="submit"
              disabled={loading || uploadingCover || uploadingFile}
              className="px-5 cursor-pointer py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
            >
              {loading ? text.saving : text.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookModal;