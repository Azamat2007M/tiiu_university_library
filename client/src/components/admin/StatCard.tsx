import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle: string;
  icon: LucideIcon;
  loading?: boolean;
  isLive?: boolean;
}

export function StatCard({ title, value, subtitle, icon: Icon, loading, isLive }: StatCardProps) {
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col justify-between min-h-[120px]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500 flex items-center gap-2">
          {title}
          {isLive && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          )}
        </span>
        <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
          <Icon size={18} />
        </div>
      </div>
      <div className="mt-4">
        {loading ? (
          <div className="h-8 w-20 bg-slate-200 animate-pulse rounded" />
        ) : (
          <div className="text-2xl font-bold text-slate-900 tracking-tight">{value}</div>
        )}
        <div className="text-xs text-slate-500 mt-1">{subtitle}</div>
      </div>
    </div>
  );
}