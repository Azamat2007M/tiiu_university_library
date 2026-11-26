'use client';

import { useRef, useState, useEffect, useCallback, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryBarProps {
  children: ReactNode;
  className?: string;
}

export default function CategoryBar({ children, className = 'py-2' }: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('scroll', updateScrollState, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('resize', updateScrollState);

    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      el.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', updateScrollState);
      resizeObserver.disconnect();
    };
  }, [updateScrollState, children]);

  const scrollByOffset = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      {canScrollLeft && (
        <div className="hidden md:flex items-center absolute left-0 top-0 bottom-0 z-10 bg-gradient-to-r from-[#fffaf2] via-[#fffaf2]/90 to-transparent pr-4 pointer-events-none">
          <button
            type="button"
            onClick={() => scrollByOffset(-280)}
            aria-label="Scroll categories left"
            className="pointer-events-auto w-8 h-8 rounded-full bg-white border border-[#FFF3E0] shadow-sm text-[#0f172b] hover:bg-[#0f172b] hover:text-white transition-all flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      )}

      <div
        ref={scrollRef}
        className={`flex items-center gap-2 overflow-x-auto no-scrollbar ${className}`}
      >
        {children}
      </div>

      {canScrollRight && (
        <div className="hidden md:flex items-center absolute right-0 top-0 bottom-0 z-10 bg-gradient-to-l from-[#fffaf2] via-[#fffaf2]/90 to-transparent pl-4 pointer-events-none">
          <button
            type="button"
            onClick={() => scrollByOffset(280)}
            aria-label="Scroll categories right"
            className="pointer-events-auto w-8 h-8 rounded-full bg-white border border-[#FFF3E0] shadow-sm text-[#0f172b] hover:bg-[#0f172b] hover:text-white transition-all flex items-center justify-center cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
