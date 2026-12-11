'use client';

import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { AdminStats, getLocalizedText } from '@/services/admin';
import { useLanguage } from '@/context/LanguageContext';

const CATEGORY_COLORS = [
  '#0f172b',
  '#2563eb',
  '#d97706',
  '#059669',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#ea580c',
  '#4f46e5',
  '#64748b',
];

interface DashboardChartsProps {
  stats: AdminStats | null;
  loading: boolean;
}

export function DashboardCharts({ stats, loading }: DashboardChartsProps) {
  const { lang, t } = useLanguage();
  const chartText = t.dashboard.charts;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const categoryData = (stats?.books_by_category || []).map((item, idx) => ({
    name: getLocalizedText(item.name, lang) || `#${item.category_id}`,
    count: item.count,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }));

  const nonZeroCategoryData = categoryData.filter((item) => item.count > 0);
  const totalBooks = stats?.total_books || 0;

  const dailyVisits = (stats?.daily_visits || []).map((item) => ({
    ...item,
    shortDate: item.date.slice(5),
  }));

  const languageData = stats?.books_by_language || [];

  if (loading || !mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 h-80 animate-pulse" />
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 h-80 animate-pulse" />
        <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 h-72 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          {chartText.categoryDistribution}
        </h2>

        {categoryData.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400 py-12">
            {chartText.noCategories}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
            <div className="relative w-full sm:w-56 h-56 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroCategoryData.length > 0 ? nonZeroCategoryData : [{ name: '-', count: 1, color: '#e2e8f0' }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={nonZeroCategoryData.length > 1 ? 2 : 0}
                    dataKey="count"
                    stroke="none"
                  >
                    {(nonZeroCategoryData.length > 0 ? nonZeroCategoryData : [{ name: '-', count: 1, color: '#e2e8f0' }]).map(
                      (entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      )
                    )}
                  </Pie>
                  {nonZeroCategoryData.length > 0 && (
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as { name: string; count: number; color: string };
                        const pct = totalBooks > 0 ? Math.round((item.count / totalBooks) * 100) : 0;
                        return (
                          <div className="bg-white border border-[#FFF3E0] rounded-xl shadow-md px-3 py-2 text-xs">
                            <p className="font-semibold text-[#0f172b]">{item.name}</p>
                            <p className="text-slate-600 mt-0.5">
                              {item.count} {chartText.booksUnit} ({pct}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-[#0f172b] tabular-nums">{totalBooks}</span>
                <span className="text-[11px] font-medium text-slate-500">{chartText.categoryTotal}</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2 max-h-56 overflow-y-auto pr-1">
              {categoryData.map((cat, idx) => {
                const pct = totalBooks > 0 ? Math.round((cat.count / totalBooks) * 100) : 0;
                return (
                  <div key={idx} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-slate-700 font-medium truncate">{cat.name}</span>
                    </div>
                    <span className="text-slate-500 font-semibold shrink-0 tabular-nums">
                      {cat.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col">
        <h2 className="text-base font-semibold text-slate-900 mb-4">{chartText.dailyVisits}</h2>
        <div className="w-full h-56 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyVisits} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="visitsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFF3E0" vertical={false} />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as { date: string; visitors: number };
                  return (
                    <div className="bg-white border border-[#FFF3E0] rounded-xl shadow-md px-3 py-2 text-xs">
                      <p className="font-semibold text-[#0f172b]">{item.date}</p>
                      <p className="text-slate-600 mt-0.5">
                        {chartText.visitors}: <span className="font-bold text-[#0f172b]">{item.visitors}</span>
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="visitors"
                stroke="#2563eb"
                strokeWidth={2.5}
                fill="url(#visitsGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">{chartText.booksByLanguage}</h2>
        <div className="w-full h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={languageData} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFF3E0" vertical={false} />
              <XAxis
                dataKey="language"
                tick={{ fontSize: 12, fill: '#0f172b', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#fffaf2' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as { language: string; count: number };
                  return (
                    <div className="bg-white border border-[#FFF3E0] rounded-xl shadow-md px-3 py-2 text-xs">
                      <p className="font-semibold text-[#0f172b]">{item.language}</p>
                      <p className="text-slate-600 mt-0.5">
                        {item.count} {chartText.booksUnit}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="count" fill="#0f172b" radius={[8, 8, 0, 0]} maxBarSize={64} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
