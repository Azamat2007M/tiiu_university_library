'use client';

import { useState, useEffect } from 'react';
import { X, UserPlus, UserCog, Loader2 } from 'lucide-react';
import { adminApi, CreateAdminPayload, UpdateAdminPayload, AdminUser } from '@/services/admin';
import { useLanguage } from '@/context/LanguageContext';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  adminToEdit?: AdminUser | null;
}

export function AdminModal({ isOpen, onClose, onSuccess, adminToEdit }: AdminModalProps) {
  const { t } = useLanguage();
  const modalText = t.adminAdmins.modal;

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setPassword('');
      if (adminToEdit) {
        setEmail(adminToEdit.email);
        setFullName(adminToEdit.full_name || '');
      } else {
        setEmail('');
        setFullName('');
      }
    }
  }, [isOpen, adminToEdit]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (adminToEdit) {
        const payload: UpdateAdminPayload = {
          email,
          full_name: fullName.trim() || undefined,
        };
        if (password) {
          payload.password = password;
        }
        await adminApi.updateAdmin(adminToEdit.id, payload);
      } else {
        const payload: CreateAdminPayload = {
          email,
          full_name: fullName.trim() || undefined,
          password,
        };
        await adminApi.createAdmin(payload);
      }
      
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || modalText.errGeneral);
    } finally {
      setLoading(false);
    }
  };

  const isEditing = !!adminToEdit;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <UserCog className="w-5 h-5 text-blue-600" />
            ) : (
              <UserPlus className="w-5 h-5 text-blue-600" />
            )}
            <h2 className="text-lg font-semibold text-slate-900">
              {isEditing ? modalText.editTitle : modalText.createTitle}
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg border border-red-100">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {modalText.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={modalText.emailPlaceholder}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {modalText.fullNameLabel}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={modalText.fullNamePlaceholder}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {isEditing ? modalText.newPasswordLabel : modalText.passwordLabel}
            </label>
            <input
              type="password"
              required={!isEditing}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={modalText.passwordPlaceholder}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {modalText.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {isEditing ? modalText.save : modalText.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}