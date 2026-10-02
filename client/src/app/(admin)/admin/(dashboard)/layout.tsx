import { Toaster } from 'sonner';
import Sidebar from '../../../../components/admin/Sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50 antialiased">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
      
      {/* Провайдер тостов подключается здесь */}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}