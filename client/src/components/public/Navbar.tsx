'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Search, Globe, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { SearchInput } from './SearchInput';

const LANGUAGES = [
  { code: 'uz', name: 'O‘zbekcha', short: 'UZ' },
  { code: 'ru', name: 'Русский', short: 'RU' },
  { code: 'en', name: 'English', short: 'EN' },
] as const;

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Закрытие выпадающего списка языков при клике снаружи
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedLanguage = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-50 bg-[#fffaf2]/95 backdrop-blur-md border-b border-[#FFF3E0] shadow-2xs transition-all">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-18 sm:h-22 flex items-center justify-between gap-3 sm:gap-6 relative">
        {isMobileSearchOpen ? (
          <div className="absolute inset-0 z-50 bg-[#fffaf2] px-3 sm:px-4 flex flex-col pt-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-2.5 w-full">
              <div className="flex-1">
                <SearchInput
                  placeholder={t.search?.placeholder || t.navbar?.searchPlaceholder}
                  lang={lang}
                  autoFocus
                  onSelectBookCallback={() => setIsMobileSearchOpen(false)}
                />
              </div>
              
              <button
                onClick={() => setIsMobileSearchOpen(false)}
                className="h-12 px-4 rounded-2xl bg-[#FFF3E0] hover:bg-[#FFF3E0]/80 text-[#0f172b] font-bold text-xs sm:text-sm shrink-0 active:scale-95 transition-all flex items-center justify-center border border-[#FFF3E0]"
              >
                {t.search?.cancel || 'Отмена'}
              </button>
            </div>

          </div>
        ) : null}

        {/* ----------------- 1. ЛОГОТИП ----------------- */}
        <Link href="/" className="flex items-center group shrink-0">
          <div className="w-11 h-11 sm:w-15 sm:h-15 rounded-xl sm:rounded-2xl overflow-hidden p-0.5 group-hover:scale-105 transition-all duration-300 flex items-center justify-center">
            <img
              src="/Logo.png"
              alt="Logo"
              className="w-full h-full object-contain rounded-lg"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        </Link>

        {/* ----------------- 2. ПОИСК ДЛЯ ДЕСКТОПА ----------------- */}
        <div className="hidden md:block flex-1 max-w-2xl">
          <SearchInput
            placeholder={t.search?.placeholder || t.navbar?.searchPlaceholder}
            lang={lang}
          />
        </div>

        {/* ----------------- 3. КНОПКИ СПРАВА (ПОИСК МОБИЛЬНЫЙ + ЯЗЫК) ----------------- */}
        <div className="flex items-center gap-2.5 shrink-0">
          
          {/* Иконка поиска (видима только на мобильных < md) */}
          <button
            onClick={() => setIsMobileSearchOpen(true)}
            className="md:hidden w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-2xl bg-white border border-[#FFF3E0] text-[#0f172b] hover:bg-[#FFF3E0] active:scale-95 transition-all shadow-2xs"
            title={t.search?.placeholder || 'Поиск'}
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Переключатель языка (Увеличенный рост и отступы) */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              className={`h-11 sm:h-13 flex items-center gap-2 px-3.5 sm:px-5 rounded-2xl border text-xs sm:text-sm font-bold transition-all duration-200 ${
                isLangOpen
                  ? 'bg-[#FFF3E0] border-slate-300 text-[#0f172b]'
                  : 'bg-white border-[#FFF3E0] text-[#0f172b] hover:bg-slate-50/80 shadow-2xs'
              }`}
            >
              <Globe className="w-4 h-4 text-slate-500 shrink-0" />
              
              <span className="sm:hidden font-extrabold tracking-wide">{selectedLanguage.short}</span>
              <span className="hidden sm:inline font-semibold">{selectedLanguage.name}</span>

              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  isLangOpen ? 'rotate-180 text-[#0f172b]' : ''
                }`}
              />
            </button>

            {/* Выпадающий список языков */}
            {isLangOpen && (
              <div className="absolute right-0 mt-2.5 w-40 sm:w-44 bg-white border border-[#FFF3E0] rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                {LANGUAGES.map((l) => {
                  const isActive = lang === l.code;
                  return (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLang(l.code as 'uz' | 'ru' | 'en');
                        setIsLangOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm transition-all flex items-center justify-between ${
                        isActive
                          ? 'bg-[#FFF3E0] text-[#0f172b] font-extrabold'
                          : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0f172b] font-medium'
                      }`}
                    >
                      <span>{l.name}</span>
                      <span className="text-[10px] text-slate-400 uppercase font-mono font-bold">{l.short}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
}