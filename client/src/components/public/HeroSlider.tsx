'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

interface LocalizedString {
  uz?: string;
  ru?: string;
  en?: string;
}

interface NestedBookData {
  id: number;
  title?: LocalizedString | string;
  author?: LocalizedString | string;
  cover_url?: string | null;
  cover_image_url?: string | null;
}

interface SlideBookItem {
  id: number;
  slide_id?: number;
  book_id?: number;
  position?: number;
  book?: NestedBookData;
  cover_url?: string | null;
  cover_image_url?: string | null;
  title?: LocalizedString | string;
}

interface HeroSlide {
  id: number;
  category_key?: string;
  badge_uz?: string;
  badge_ru?: string;
  badge_en?: string;
  title_uz?: string;
  title_ru?: string;
  title_en?: string;
  description_uz?: string;
  description_ru?: string;
  description_en?: string;
  bg_image_url?: string;
  books?: SlideBookItem[];
}

export default function HeroSlider() {
  const { lang } = useLanguage();
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadSlides() {
      try {
        const res = await fetch('http://localhost:8000/api/v1/hero-slides/');
        if (!res.ok) {
          setSlides([]);
          return;
        }
        const data = await res.json();
        if (!isMounted) return;

        const validSlides = Array.isArray(data) ? data : [];
        setSlides(validSlides);
      } catch (err) {
        console.error('Error fetching hero slides:', err);
        setSlides([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSlides();
    return () => { isMounted = false; };
  }, []);

  const nextSlide = useCallback(() => {
    if (!slides.length) return;
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = () => {
    if (!slides.length) return;
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    if (isHovered || slides.length <= 1) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 6000);
    return () => clearInterval(interval);
  }, [isHovered, nextSlide, slides.length]);

  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-6 sm:pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-100 border border-slate-200 shadow-sm min-h-[420px] sm:min-h-[480px] lg:min-h-[520px] flex items-center animate-pulse p-6 sm:p-10 lg:p-14">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <div className="h-6 w-28 sm:w-36 bg-slate-200 rounded-full" />
              <div className="space-y-2">
                <div className="h-8 sm:h-10 w-11/12 bg-slate-200 rounded-xl" />
                <div className="h-8 sm:h-10 w-3/4 bg-slate-200 rounded-xl" />
              </div>
              <div className="space-y-2 pt-2">
                <div className="h-4 w-full bg-slate-200 rounded" />
                <div className="h-4 w-5/6 bg-slate-200 rounded" />
              </div>
              <div className="pt-4">
                <div className="h-12 w-40 sm:w-48 bg-slate-200 rounded-2xl" />
              </div>
            </div>

            <div className="hidden sm:flex lg:col-span-5 justify-center items-center h-[260px] sm:h-[300px] relative">
              <div className="relative w-full max-w-[320px] h-[260px] flex items-center justify-center">
                <div className="absolute left-2 w-28 sm:w-32 aspect-[3/4] bg-slate-200 rounded-xl transform -rotate-12" />
                <div className="absolute right-2 w-28 sm:w-32 aspect-[3/4] bg-slate-200 rounded-xl transform rotate-12" />
                <div className="z-10 w-32 sm:w-36 aspect-[3/4] bg-slate-300 rounded-2xl shadow-md" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!slides || slides.length === 0) return null;

  const currentSlide = slides[currentIndex] || slides[0];
  const slideItems = (currentSlide?.books || []).slice(0, 3);

  const getField = (field: 'badge' | 'title' | 'description') => {
    if (!currentSlide) return '';
    const key = `${field}_${lang}` as keyof HeroSlide;
    const fallbackKey = `${field}_ru` as keyof HeroSlide;
    return (currentSlide[key] as string) || (currentSlide[fallbackKey] as string) || '';
  };

  const getBookCover = (item: SlideBookItem) => {
    return (
      item?.book?.cover_url ||
      item?.book?.cover_image_url ||
      item?.cover_url ||
      item?.cover_image_url ||
      ''
    );
  };

  const getBookTitle = (item: SlideBookItem) => {
    const rawTitle = item?.book?.title || item?.title;
    if (!rawTitle) return 'Book cover';
    if (typeof rawTitle === 'string') return rawTitle;
    return rawTitle[lang as keyof LocalizedString] || rawTitle.ru || 'Book cover';
  };

  const getBookId = (item: SlideBookItem) => {
    return item?.book?.id || item?.book_id || item?.id;
  };

  const badgeText = getField('badge');
  const titleText = getField('title');
  const descText = getField('description');

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-6 sm:pb-8">
      <div
        className="relative overflow-hidden rounded-3xl border border-slate-200/80 shadow-xl min-h-[440px] sm:min-h-[480px] lg:min-h-[520px] flex items-center bg-slate-900"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {currentSlide?.bg_image_url && (
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000 scale-105"
            style={{ backgroundImage: `url(${currentSlide.bg_image_url})` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/50 backdrop-blur-[2px]" />

        {/* Используем grid с изменением порядка элементов: на мобильных книги сверху (col-start-1), текст снизу (col-start-2), на lg экранах классический порядок через order */}
        <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 p-6 sm:p-10 lg:p-14 items-center">
          
          {/* Блок книг: на мобильных сверху (order-1), на больших экранах справа (lg:order-2 lg:col-span-5) */}
          {slideItems.length > 0 && (
            <div className="order-1 lg:order-2 lg:col-span-5 flex justify-center items-center h-[220px] sm:h-[260px] lg:h-[340px] relative">
              <div className="relative w-full max-w-[280px] sm:max-w-[340px] lg:max-w-[380px] h-full flex items-end justify-center pb-2 sm:pb-4">
                
                {/* Левая книга */}
                {slideItems[0] && getBookCover(slideItems[0]) && (
                  <Link
                    href={`/catalog/${getBookId(slideItems[0])}`}
                    className="absolute bottom-2 sm:bottom-4 left-10 sm:left-6 w-24 sm:w-32 lg:w-40 aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-white/20 transition-all duration-500 transform -rotate-12 origin-bottom-left hover:rotate-0 hover:scale-105 hover:z-30 block"
                  >
                    <img
                      src={getBookCover(slideItems[0])}
                      alt={getBookTitle(slideItems[0])}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                )}

                {/* Правая книга (если есть 3 книги) */}
                {slideItems[2] && getBookCover(slideItems[2]) && (
                  <Link
                    href={`/catalog/${getBookId(slideItems[2])}`}
                    className="absolute bottom-2 sm:bottom-4 right-10 sm:right-6 w-24 sm:w-32 lg:w-40 aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-white/20 transition-all duration-500 transform rotate-12 origin-bottom-right hover:rotate-0 hover:scale-105 hover:z-30 block"
                  >
                    <img
                      src={getBookCover(slideItems[2])}
                      alt={getBookTitle(slideItems[2])}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                )}

                {/* Центральная книга */}
                {slideItems[1] && getBookCover(slideItems[1]) && (
                  <Link
                    href={`/catalog/${getBookId(slideItems[1])}`}
                    className="z-20 relative bottom-1 sm:bottom-2 w-28 sm:w-36 lg:w-44 aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] border border-white/30 transition-all duration-500 hover:scale-105 block"
                  >
                    <img
                      src={getBookCover(slideItems[1])}
                      alt={getBookTitle(slideItems[1])}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                )}

                {/* Если в слайде ровно 1 книга */}
                {slideItems.length === 1 && getBookCover(slideItems[0]) && (
                  <Link
                    href={`/catalog/${getBookId(slideItems[0])}`}
                    className="z-20 relative bottom-1 sm:bottom-2 w-32 sm:w-40 lg:w-48 aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] border border-white/30 transition-all duration-500 hover:scale-105 block"
                  >
                    <img
                      src={getBookCover(slideItems[0])}
                      alt={getBookTitle(slideItems[0])}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                )}

              </div>
            </div>
          )}

          {/* Текстовый блок: на мобильных снизу (order-2), на больших экранах слева (lg:order-1 lg:col-span-7) */}
          <div className="order-2 lg:order-1 lg:col-span-7 space-y-3 sm:space-y-6 text-white text-center lg:text-left">
            {badgeText && (
              <div className="inline-flex items-center px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-amber-200 tracking-wide">
                {badgeText}
              </div>
            )}

            {titleText && (
              <h1 className="text-xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-snug sm:leading-tight text-white">
                {titleText}
              </h1>
            )}

            {descText && (
              <p className="text-xs sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0 font-normal line-clamp-2 sm:line-clamp-none">
                {descText}
              </p>
            )}

            <div className="pt-2 pb-4">
              <Link
                href={
                  currentSlide?.category_key
                    ? `/catalog?category=${currentSlide.category_key}`
                    : '/catalog'
                }
                className="inline-flex items-center gap-2 px-6 py-3 sm:px-7 sm:py-3.5 rounded-2xl bg-white text-slate-900 font-bold text-xs sm:text-sm hover:bg-slate-100 transition-all duration-200 shadow-xl active:scale-95"
              >
                <span>
                  {lang === 'uz' && 'Barchasini ko‘rish'}
                  {lang === 'ru' && 'Смотреть все книги'}
                  {lang === 'en' && 'Explore Category'}
                </span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
          </div>

        </div>

        {/* Навигация */}
        {slides.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              aria-label="Previous slide"
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 rounded-full bg-black/30 hover:bg-black/50 text-white/80 hover:text-white backdrop-blur-md transition-all border border-white/10 hidden sm:flex"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <button
              onClick={nextSlide}
              aria-label="Next slide"
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 rounded-full bg-black/30 hover:bg-black/50 text-white/80 hover:text-white backdrop-blur-md transition-all border border-white/10 hidden sm:flex"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
              </svg>
            </button>

            <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === currentIndex ? 'w-6 sm:w-8 bg-white' : 'w-1.5 sm:w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          </>
        )}

      </div>
    </section>
  );
}