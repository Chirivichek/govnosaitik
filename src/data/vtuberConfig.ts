/** Тип иконки соцсети (маппится на lucide-react в UI). */
export type SocialIconType =
  | 'twitch'
  | 'youtube'
  | 'telegram'
  | 'discord'
  | 'x'
  | 'globe';

export interface SocialLink {
  id: string;
  name: string;
  url: string;
  /** Развёрнутое описание контента, который выходит на платформе. */
  description: string;
  /** Цвет акцента для иконки/обводки. */
  color: string;
  icon: SocialIconType;
}

export interface Profile {
  name: string;
  nickname: string;
  slogan: string;
  greeting: string;
  avatarPlaceholder: string;
  artPlaceholder: string;
  /** Путь к изображению аватара (публичная папка /art или импортированный ассет). */
  avatarImage: string;
  /** Путь к основному арту 16:9. */
  artImage: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  /** Публичный URL изображения (локальный /art/... или Supabase Storage). */
  imageUrl: string;
}

export interface DonationPanel {
  id: string;
  title: string;
  description: string;
  /** Баннер панели: локальный /art/... или публичный URL Supabase Storage. */
  imageUrl: string;
  /** Внешняя ссылка на страницу поддержки. */
  url: string;
  /** Необязательная метка: «Основной», «Подписка», «Подарки» и т.п. */
  badge?: string;
}

export interface CharacterTraits {
  debutDate: string;
  birthday: string;
  height: string;
  fanName: string;
  favoriteGames: string[];
  hashtags: string[];
}

export interface AboutData {
  lore: string[];
  facts: string[];
  traits: CharacterTraits;
}

export type StreamStatus = 'planned' | 'offline';

export interface StreamEntry {
  day: string;
  time: string;
  title: string;
  game: string;
  status: StreamStatus;
}

export interface ContactData {
  email: string;
  managerTag: string;
}

export interface TwitchSettings {
  /** Логин канала Twitch без адреса сайта, например `neromorwolfy`. */
  channel: string;
  /** Принудительно включает режим LIVE для проверки эффектов из админки. */
  forceLiveTest?: boolean;
  /** Текст live-баннера на сайте. */
  liveAnnouncement?: string;
}

export interface VTuberConfig {
  profile: Profile;
  socials: SocialLink[];
  about: AboutData;
  schedule: StreamEntry[];
  gallery: GalleryItem[];
  donations: DonationPanel[];
  contacts: ContactData;
  twitch?: TwitchSettings;
}

/** Порядок дней недели для сетки расписания. */
export const weekDays: string[] = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

/** Единый источник данных: тексты, ссылки, характеристики и расписание. */
export const vtuberConfig: VTuberConfig = {
  profile: {
    name: 'Лис',
    nickname: 'NeromorWolfy',
    slogan: 'Здесь должна быть слоган персонажа — короткая фраза, которая его характеризует.',
    greeting: 'Здесь должна быть приветственная строка персонажа для зрителей — короткое приветствие.',
    avatarPlaceholder: 'Канадская Волчица',
    artPlaceholder: 'Место для арта 16:9 / Live2D',
    avatarImage: '/art/avatar-placeholder.svg',
    artImage: '/art/hero-placeholder.jpg',
  },

  socials: [
    {
      id: 'twitch',
      name: 'Twitch',
      url: 'https://www.twitch.tv/neromorwolfy',
      description:
        'Прямые эфиры с играми, лор-миссиями и челленджами. Здесь можно застать живое общение с чатом и неожиданные повороты сюжета.',
      color: '#9146ff',
      icon: 'twitch',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      url: 'https://www.youtube.com/@neromorgaming517',
      description:
        'Записи прошедших стримов, нарезки лучших моментов и редкие видеоформаты — всё, что хочется пересмотреть.',
      color: '#ff4e45',
      icon: 'youtube',
    },
    {
      id: 'telegram',
      name: 'Telegram',
      url: 'https://t.me/neromorik',
      description:
        'Анонсы эфиров, закулисье, свежие арты и короткие новости проекта. Самый быстрый способ ничего не пропустить.',
      color: '#38bdf8',
      icon: 'telegram',
    },
    // {
    //   id: 'discord',
    //   name: 'Discord',
    //   url: 'https://discord.gg/',
    //   description: 'Комьюнити-сервер с анонсами, тикетами и общением вне эфиров.',
    //   color: '#5865f2',
    //   icon: 'discord',
    // },
    // {
    //   id: 'x',
    //   name: 'X / Twitter',
    //   url: 'https://x.com/',
    //   description: 'Короткие новости, репосты артов и мгновенные апдейты.',
    //   color: '#e7e9ea',
    //   icon: 'x',
    // },
  ],

  twitch: {
    // Логин канала берётся из ссылки Twitch выше. Изменить можно в админке.
    channel: 'neromorwolfy',
    forceLiveTest: false,
    liveAnnouncement: 'ЭФИР НАЧАЛСЯ! Залетаем на огонёк!',
  },

  about: {
    // ЛОР — тексты-заполнители: после подключения админ-панели их будет заполнять заказчик.
    lore: [
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ПЕРВАЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: полное описание персонажа, его истории и мотивации.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ВТОРАЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: продолжение истории, ключевые события и характеры.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ТРЕТЬЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: развитие сюжета, трансформации и будущие планы.',
    ],
    facts: [
      'ЗДЕСЬ ДОЛЖЕН БЫТЬ ПЕРВЫЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
      'ЗДЕСЬ ДОЛЖЕН БЫТЬ ВТОРОЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
      'ЗДЕСЬ ДОЛЖЕН БЫТЬ ТРЕТИЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
    ],
    traits: {
      debutDate: '14.02.2025',
      birthday: '23 октября',
      height: '168 см',
      fanName: 'Охотники за неоном',
      favoriteGames: ['Minecraft', 'Elden Ring', 'Valorant', 'Hollow Knight'],
      hashtags: ['#НеонВолчица', '#NeonWolf', '#ЛикующийХаос'],
    },
  },

  gallery: [
    {
      id: 'neon-howl',
      title: 'Неоновый вой',
      description: 'Портрет героини в свете ночного города.',
      imageUrl: '/art/gallery-1.svg',
    },
    {
      id: 'moon-shards',
      title: 'Осколки луны',
      description: 'Этюд с холодным светом и звёздной пылью.',
      imageUrl: '/art/gallery-2.svg',
    },
    {
      id: 'cyber-hunt',
      title: 'Кибер-охота',
      description: 'Динамичная сцена погони по неоновым крышам.',
      imageUrl: '/art/gallery-3.svg',
    },
    {
      id: 'forest-dream',
      title: 'Лесной сон',
      description: 'Тихая иллюстрация с туманом и тёплыми огнями.',
      imageUrl: '/art/gallery-4.svg',
    },
    {
      id: 'midnight-tea',
      title: 'Полночный чай',
      description: 'Уютный арт с любимыми напитками и мягким светом.',
      imageUrl: '/art/gallery-5.svg',
    },
    {
      id: 'system-glitch',
      title: 'Глитч в системе',
      description: 'Экспериментальный арт с цифровыми искажениями.',
      imageUrl: '/art/gallery-6.svg',
    },
  ],

  donations: [
    {
      id: 'donationalerts',
      title: 'DonationAlerts — Поддержать стрим',
      description:
        'Донат на развитие канала и новые эфиры. В сообщении можно указать тему для озвучки — прочитаю её на ближайшем стриме.',
      imageUrl: '/art/donations/donationalerts.svg',
      url: 'https://www.donationalerts.com/r/neromorwolfy',
      badge: 'Основной',
    },
    {
      id: 'boosty',
      title: 'Boosty — Эксклюзивный контент и арты',
      description:
        'Подписка открывает эксклюзивные арты, закулисье, ранний доступ к контенту и тёплые посты для своих.',
      imageUrl: '/art/donations/boosty.svg',
      url: 'https://boosty.to/neromorwolfy',
      badge: 'Подписка',
    },
    {
      id: 'wishlist',
      title: 'Wishlist / Подарки',
      description:
        'Подарить что-то из вишлиста: игры, девайсы или милые вещи для стрим-румы. Каждому подарку я очень радуюсь!',
      imageUrl: '/art/donations/wishlist.svg',
      url: 'https://throne.com/neromorwolfy',
      badge: 'Подарки',
    },
  ],

  schedule: [
    { day: 'Понедельник', time: '19:00', title: 'Ночной город', game: 'Minecraft', status: 'planned' },
    { day: 'Вторник', time: '18:30', title: 'Лор-миссия', game: 'Elden Ring', status: 'planned' },
    { day: 'Среда', time: '21:00', title: 'Слепой челлендж', game: 'Valorant', status: 'planned' },
    { day: 'Четверг', time: '19:00', title: 'Творческий вечер', game: 'Art & Chill', status: 'offline' },
    { day: 'Пятница', time: '19:00', title: 'Шоу: Киберпанк', game: 'Cyberpunk 2077', status: 'planned' },
    { day: 'Суббота', time: '16:00', title: 'Серия: Судьба Диких земель', game: 'Minecraft', status: 'planned' },
    { day: 'Воскресенье', time: '—', title: 'Выходной', game: '—', status: 'offline' },
  ],

  contacts: {
    email: 'neromorwolfy@gmail.com',
    managerTag: 'SunHui Vi Chai',
  },
};
