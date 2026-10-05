'use client';

import PopularBooks from '@/components/public/books/PopularBooks';
import CategoriesSection from '@/components/public/CategoriesSection';
import HeroSlider from '@/components/public/HeroSlider';

export default function HomePage() {
  return (
    <div className="space-y-8">
      <CategoriesSection />
      <HeroSlider />
      <PopularBooks />
    </div>
  );
}