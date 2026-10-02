'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import {
  LayoutDashboard,
  BookOpen,
  Bookmark,
  Image as ImageIcon,
  LogOut,
  Globe,
  ChevronDown,
  Users,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const LANGUAGES = [
  { code: 'uz', name: 'O‘zbekcha', short: 'UZ' },
  { code: 'ru', name: 'Русский', short: 'RU' },
  { code: 'en', name: 'English', short: 'EN' },
] as const;

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    Cookies.remove('access_token');
    router.push('/admin/login');
    router.refresh();
  };

  const selectedLanguage = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const navItems = [
    { title: t.sidebar.dashboard, path: '/admin', icon: LayoutDashboard },
    { title: t.sidebar.books, path: '/admin/books', icon: BookOpen },
    { title: t.sidebar.categories, path: '/admin/categories', icon: Bookmark },
    { title: t.sidebar.heroSlides, path: '/admin/hero', icon: ImageIcon },
    { title: t.sidebar.admins || 'Администраторы', path: '/admin/admins', icon: Users },
  ];

  return (
    <aside
      className={`bg-[#0f172a] text-slate-300 min-h-screen flex flex-col justify-between border-r border-slate-800 select-none shrink-0 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div>
        {/* Шапка Сайдбара */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden transition-all duration-300">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-sm">
                TL
              </div>
              <div className="truncate">
                <h1 className="text-sm font-semibold text-white leading-tight truncate">TIIU Library</h1>
                <span className="text-[11px] text-slate-400 block truncate">Admin Panel</span>
              </div>
            </div>
          )}

          {isCollapsed && (
            <div className="w-8 h-8 mx-auto rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-sm shrink-0">
              TL
            </div>
          )}

          {/* Кнопка сворачивания / разворачивания */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ${
              isCollapsed ? 'mx-auto mt-2' : ''
            }`}
            title={isCollapsed ? 'Развернуть панель' : 'Свернуть панель'}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {/* Переключатель языка */}
        <div className="p-3 border-b border-slate-800/60">
          <div className="relative" ref={langRef}>
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center' : 'justify-between px-3'
              } py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-200 transition-colors`}
              title={selectedLanguage.name}
            >
              <div className="flex items-center gap-2">
                <Globe size={16} className="text-slate-400 shrink-0" />
                {!isCollapsed && <span className="truncate">{selectedLanguage.name}</span>}
              </div>
              {!isCollapsed && (
                <ChevronDown
                  size={14}
                  className={`text-slate-400 transition-transform ${isLangOpen ? 'rotate-180' : ''}`}
                />
              )}
            </button>

            {isLangOpen && (
              <div
                className={`absolute ${
                  isCollapsed ? 'left-full ml-2 top-0 w-32' : 'left-0 right-0 mt-1.5'
                } bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 z-50`}
              >
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLang(l.code as 'uz' | 'ru' | 'en');
                      setIsLangOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                      lang === l.code
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {isCollapsed ? l.short : l.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Навигационное меню */}
        <nav className="p-3 space-y-1">
          {!isCollapsed && (
            <div className="px-3 py-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              {t.sidebar.menu}
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;

            return (
              <Link
                key={item.path}
                href={item.path}
                title={isCollapsed ? item.title : undefined}
                className={`flex items-center ${
                  isCollapsed ? 'justify-center' : 'gap-3 px-3'
                } py-2.5 rounded-md text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon size={18} className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {!isCollapsed && <span className="truncate">{item.title}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Нижний блок: Переход на сайт и Выход */}
      <div className="p-3 border-t border-slate-800 space-y-1">
        {/* Кнопка «На сайт» */}
        <Link
          href="/"
          title={isCollapsed ? (t.sidebar as any).publicSite || 'На сайт' : undefined}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center' : 'gap-3 px-3'
          } py-2 rounded-md text-sm font-medium text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors`}
        >
          <ExternalLink size={18} className="shrink-0" />
          {!isCollapsed && <span className="truncate">{(t.sidebar as any).publicSite || 'На сайт'}</span>}
        </Link>

        {/* Кнопка «Выйти» */}
        <button
          onClick={handleLogout}
          title={isCollapsed ? t.sidebar.logout : undefined}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center' : 'gap-3 px-3'
          } py-2 rounded-md text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors`}
        >
          <LogOut size={18} className="shrink-0" />
          {!isCollapsed && <span className="truncate">{t.sidebar.logout}</span>}
        </button>
      </div>
    </aside>
  );
}