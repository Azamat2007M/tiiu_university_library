'use client';

import PopularBooks from '@/components/public/books/PopularBooks';
import HeroSlider from '@/components/public/HeroSlider';

export default function HomePage() {
  return (
    <div className="space-y-8">
      <HeroSlider />
      <PopularBooks />
    </div>
  );
}