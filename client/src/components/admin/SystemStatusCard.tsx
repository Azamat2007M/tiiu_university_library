'use client';

import { useLanguage } from '@/context/LanguageContext';

interface SystemStatusProps {
  isBackendOnline: boolean;
  loading?: boolean;
}

export function SystemStatusCard({ isBackendOnline, loading }: SystemStatusProps) {
  const { t } = useLanguage();
  const dashText = t.adminDashboard;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
      <div>
        <h2 className="text-base font-semibold text-slate-900 mb-4">{dashText.serviceStatus}</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">{dashText.backendApi}</span>
            {loading ? (
              <div className="h-5 w-16 bg-slate-200 animate-pulse rounded-full" />
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                  isBackendOnline
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isBackendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
                  }`}
                />
                {isBackendOnline ? dashText.online : dashText.offline}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">{dashText.database}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {dashText.connected}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-400 flex items-center justify-between">
        <span>{dashText.apiVersion}</span>
        <span>TIIU Engine</span>
      </div>
    </div>
  );
}