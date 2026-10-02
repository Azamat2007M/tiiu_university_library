'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Shield, Edit2, Trash2, UserCheck } from 'lucide-react';
import { adminApi, AdminUser, getCurrentAdminId } from '@/services/admin';
import { AdminModal } from '@/components/admin/AdminModal';
import { DeleteConfirmModal } from '@/components/admin/DeleteConfirmModal';
import { useLanguage } from '@/context/LanguageContext';

export default function AdminsPage() {
  const { t } = useLanguage();
  const adminsText = t.adminAdmins;

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentAdminId, setCurrentAdminId] = useState<number | null>(null);

  // Модалка создания/редактирования
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);

  // Модалка удаления
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdmins();
      setAdmins(data);
      setCurrentAdminId(getCurrentAdminId());
    } catch (err: any) {
      console.error('Ошибка загрузки администраторов:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const openCreateModal = () => {
    setEditingAdmin(null);
    setIsModalOpen(true);
  };

  const openEditModal = (admin: AdminUser) => {
    setEditingAdmin(admin);
    setIsModalOpen(true);
  };

  const openDeleteModal = (admin: AdminUser) => {
    setAdminToDelete(admin);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!adminToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAdmin(adminToDelete.id);
      setIsDeleteModalOpen(false);
      setAdminToDelete(null);
      await fetchAdmins();
    } catch (err: any) {
      alert(err.message || adminsText.deleteError);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{adminsText.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{adminsText.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAdmins}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium px-3 py-2 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus size={16} />
            {adminsText.addBtn}
          </button>
        </div>
      </div>

      {/* Таблица */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 text-base">{adminsText.title}</h2>
          <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-medium">
            Total: {admins.length}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-sm">...</div>
        ) : admins.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">{adminsText.emptyData}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">{adminsText.colName}</th>
                  <th className="px-6 py-3 font-semibold">{adminsText.colEmail}</th>
                  <th className="px-6 py-3 font-semibold">{adminsText.colRole}</th>
                  <th className="px-6 py-3 font-semibold">{adminsText.colStatus}</th>
                  <th className="px-6 py-3 font-semibold text-right">{adminsText.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((admin) => {
                  const isSelf = currentAdminId !== null && admin.id === currentAdminId;

                  return (
                    <tr
                      key={admin.id}
                      className={`transition-colors group ${
                        isSelf ? 'bg-blue-50/40 hover:bg-blue-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelf
                              ? 'bg-blue-600 text-white'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {(admin.full_name || admin.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="truncate">{admin.full_name || '—'}</span>
                          {isSelf && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white shadow-xs uppercase tracking-wider">
                              <UserCheck size={10} />
                              {adminsText.youBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 truncate">{admin.email}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                          <Shield size={12} />
                          {admin.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            admin.is_active
                              ? 'bg-green-50 text-green-700 border border-green-100'
                              : 'bg-red-50 text-red-700 border border-red-100'
                          }`}
                        >
                          {admin.is_active ? adminsText.activeStatus : adminsText.blockedStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditModal(admin)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          
                          <button
                            onClick={() => !isSelf && openDeleteModal(admin)}
                            disabled={isSelf}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSelf
                                ? 'text-slate-300 cursor-not-allowed opacity-40'
                                : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                            title={isSelf ? adminsText.cannotDeleteSelf : 'Delete'}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Модалки */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchAdmins}
        adminToEdit={editingAdmin}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        loading={isDeleting}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={adminsText.confirmDeleteTitle}
        description={adminsText.confirmDeleteDesc.replace('{email}', adminToDelete?.email || '')}
        cancelText={adminsText.cancel}
        confirmText={adminsText.delete}
      />
    </div>
  );
}