/** Тип иконки соцсети (маппится на lucide-react в UI). */
export type SocialIconType = 'twitch' | 'youtube' | 'telegram' | 'discord' | 'x';

export interface SocialLink {
  id: string;
  name: string;
  url: string;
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

export interface VTuberConfig {
  profile: Profile;
  socials: SocialLink[];
  about: AboutData;
  schedule: StreamEntry[];
  contacts: ContactData;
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
      color: '#9146ff',
      icon: 'twitch',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      url: 'https://www.youtube.com/@neromorgaming517',
      color: '#ff4e45',
      icon: 'youtube',
    },
    {
      id: 'telegram',
      name: 'Telegram',
      url: 'https://t.me/neromorik',
      color: '#38bdf8',
      icon: 'telegram',
    },
    // {
    //   id: 'discord',
    //   name: 'Discord',
    //   url: 'https://discord.gg/',
    //   color: '#5865f2',
    //   icon: 'discord',
    // },
    // {
    //   id: 'x',
    //   name: 'X / Twitter',
    //   url: 'https://x.com/',
    //   color: '#e7e9ea',
    //   icon: 'x',
    // },
  ],

  about: {
    // ЛОР — тексты-заполнительны: после подключения админ-панели их будет заполнять заказчик.
    lore: [
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ПЕРВАЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: полное описание персонажа, его истории и мотивации.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ВТОРАЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: продолжение истории, ключевые события и характеры.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ТРЕТЬЯ ЧАСТЬ ЛОРА ПЕРСОНАЖА: развитие сюжета, трансформации и будущие планы.',
    ],
    facts: [
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ПЕРВЫЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ВТОРОЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
      'ЗДЕСЬ ДОЛЖНА БЫТЬ ТРЕТИЙ ИНТЕРЕСНЫЙ ФАКТ О ПЕРСОНАЖЕ.',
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
    managerTag: '#WolfPack_Manager',
  },
};
