'use client';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[var(--bg-footer)] border-t border-slate-200 py-6 text-center text-xs text-slate-500">
      {t.footer.rights}
    </footer>
  );
}