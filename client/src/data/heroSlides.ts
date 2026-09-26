export interface BookPreview {
  id: string;
  title: string;
  author: string;
  coverImage: string;
}

export interface HeroSlide {
  id: string;
  categoryKey: string;
  badge: {
    uz: string;
    ru: string;
    en: string;
  };
  title: {
    uz: string;
    ru: string;
    en: string;
  };
  description: {
    uz: string;
    ru: string;
    en: string;
  };
  bgImage: string; 
  popularBooks: [BookPreview, BookPreview, BookPreview];
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'it-tech',
    categoryKey: 'technology',
    badge: {
      uz: '💻 IT va Texnologiyalar',
      ru: '💻 IT и Технологии',
      en: '💻 IT & Technologies',
    },
    title: {
      uz: 'Kelajak texnologiyalari va dasturlash olami',
      ru: 'Мир современных технологий и алгоритмов',
      en: 'World of Modern Tech & Software Engineering',
    },
    description: {
      uz: 'Sun’iy intellekt, backend va tizimli arxitekturaga oid eng sara darsliklar.',
      ru: 'Передовые издания по искусственному интеллекту, веб-разработке и системной архитектуре.',
      en: 'Top-tier handbooks on AI, backend development, and computer systems engineering.',
    },
    bgImage: '/technology-b',
    popularBooks: [
      {
        id: '1',
        title: 'Clean Code',
        author: 'Robert C. Martin',
        coverImage: '/covers/clean-code.jpg',
      },
      {
        id: '2',
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        coverImage: '/covers/ddia.jpg',
      },
      {
        id: '3',
        title: 'Introduction to Algorithms',
        author: 'CLRS',
        coverImage: '/covers/clrs.jpg',
      },
    ],
  },
  {
    id: 'uzb-philosophy',
    categoryKey: 'philosophy',
    badge: {
      uz: '🏛️ O‘zbek Falsafasi',
      ru: '🏛️ Узбекская Философия и Мысль',
      en: '🏛️ Uzbek Philosophy & History',
    },
    title: {
      uz: 'Sharq renessansi va buyuk mutafakkirlar merosi',
      ru: 'Наследие великих мыслителей и Восточного Ренессанса',
      en: 'Heritage of Great Thinkers & Oriental Renaissance',
    },
    description: {
      uz: 'Al-Xorazmiy, Ibn Sino va Beruniyning dunyo sivilizatsiyasiga qo‘shgan beqiyos hissasi.',
      ru: 'Труды Аль-Хорезми, Ибн Сины, Беруни и фундаментальные работы по истории философии.',
      en: 'Profound works by Al-Khwarizmi, Avicenna, Biruni, and core philosophical treatises.',
    },
    bgImage: 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1600&q=80',
    popularBooks: [
      {
        id: '4',
        title: 'Tib Qonunlari',
        author: 'Ibn Sino',
        coverImage: '/covers/ibn-sino.jpg',
      },
      {
        id: '5',
        title: 'Hikmatlar',
        author: 'Xoja Ahmad Yassaviy',
        coverImage: '/covers/yassaviy.jpg',
      },
      {
        id: '6',
        title: 'Avesto falsafasi',
        author: 'Akademik nashr',
        coverImage: '/covers/avesto.jpg',
      },
    ],
  },
  {
    id: 'uzb-folklore',
    categoryKey: 'folklore',
    badge: {
      uz: '📖 O‘zbek Xalq Ertaklari',
      ru: '📖 Узбекский Фольклор и Сказки',
      en: '📖 Uzbek Folklore & Tales',
    },
    title: {
      uz: 'Xalq og‘zaki ijodi va sehrli ertaklar dunyosi',
      ru: 'Сокровищница народных сказок и эпоса',
      en: 'Treasury of Folklore & Mythological Tales',
    },
    description: {
      uz: 'Avloddan-avlodga o‘tib kelayotgan milliy dostonlar, ertaklar va xalq donoligi.',
      ru: 'Эпосы «Alpomish», сказки о Zumrad va Qimmat, и богатство мудрости узбекского народа.',
      en: 'Epic sagas, classic folk tales, and rich cultural stories passed down through generations.',
    },
    bgImage: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1600&q=80',
    popularBooks: [
      {
        id: '7',
        title: 'Alpomish Dostoni',
        author: 'Xalq og‘zaki ijodi',
        coverImage: '/covers/alpomish.jpg',
      },
      {
        id: '8',
        title: 'O‘zbek Xalq Ertaklari',
        author: '1-jild',
        coverImage: '/covers/ertaklar.jpg',
      },
      {
        id: '9',
        title: 'Zumrad va Qimmat',
        author: 'Nisbat nashriyoti',
        coverImage: '/covers/zumrad.jpg',
      },
    ],
  },
];