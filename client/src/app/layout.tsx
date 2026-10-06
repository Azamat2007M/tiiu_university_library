import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/context/LanguageContext';

export const metadata: Metadata = {
  metadataBase: new URL('https://tiiu-university-library.vercel.app'),

  title: {
    default: 'TTPU Digital Library | Электронная библиотека ТТПУ',
    template: '%s | TTPU Digital Library',
  },
  description:
    'Цифровая библиотека Ташкентского политехнического университета Турин (ТТПУ). Электронные учебники, книги, научные статьи и образовательные ресурсы.',
  keywords: [
    'TTPU',
    'Туринский политехнический университет',
    'Digital Library',
    'Электронная библиотека',
    'Книги ТТПУ',
    'Учебники',
    'Ташкент',
    'Tashkent University of Social Innovation',
  ],
  authors: [{ name: 'TTPU' }],
  creator: 'TTPU Digital Library',
  
  icons: {
    icon: '/Logo.png',
    shortcut: '/Logo.png',
    apple: '/Logo.png',
  },

  openGraph: {
    title: 'TTPU Digital Library — Цифровая библиотека ТТПУ',
    description:
      'Доступ к учебным материалам, книгам и научной литературе Туринского политехнического университета.',
    url: 'https://library.ttpu.uz',
    siteName: 'TTPU Digital Library',
    images: [
      {
        url: '/Logo.png',
        width: 1200,
        height: 630,
        alt: 'TTPU Digital Library Logo',
      },
    ],
    locale: 'ru_RU',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'TTPU Digital Library',
    description:
      'Цифровая библиотека Ташкентского политехнического университета Турин',
    images: ['/Logo.png'],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="antialiased bg-[#fffaf2] text-[#0f172a]">
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}