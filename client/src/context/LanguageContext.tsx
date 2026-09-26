'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { uz } from '@/dictionaries/uz';
import { ru } from '@/dictionaries/ru';
import { en } from '@/dictionaries/en';

type LangCode = 'uz' | 'ru' | 'en';

const dictionaries = { uz, ru, en };

interface LanguageContextType {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: typeof ru;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('uz');

  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang') as LangCode;
    if (savedLang && (savedLang === 'uz' || savedLang === 'ru' || savedLang === 'en')) {
      setLangState(savedLang);
    }
  }, []);

  const setLang = (newLang: LangCode) => {
    setLangState(newLang);
    localStorage.setItem('app_lang', newLang);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: dictionaries[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}