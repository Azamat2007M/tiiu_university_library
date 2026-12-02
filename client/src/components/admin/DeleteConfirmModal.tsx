'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  description?: string;
  cancelText?: string;
  confirmText?: string;
}

export function DeleteConfirmModal({
  isOpen,
  loading,
  onConfirm,
  onCancel,
  cancelText,
  confirmText,
  title,
  description,
}: DeleteConfirmModalProps) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title || t.common.confirmTitle}</h3>
            <p className="text-sm text-slate-500 mt-2">{description || t.common.confirmDesc}</p>
          </div>
        </div>
        <div className="flex bg-slate-50 p-4 gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            {cancelText || t.common.cancel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 inline-flex justify-center items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : confirmText || t.common.delete}
          </button>
        </div>
      </div>
    </div>
  );
}