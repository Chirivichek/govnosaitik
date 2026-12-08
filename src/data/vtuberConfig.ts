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
    slogan: 'Волк не тот кто волк, а тот волк, кто волк. Ауф.',
    greeting: 'Терпим, держимся',
    avatarPlaceholder: 'Канадская Волчица',
    artPlaceholder: 'Место для арта 16:9 / Live2D',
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
    {
      id: 'discord',
      name: 'Discord',
      url: 'https://discord.gg/',
      color: '#5865f2',
      icon: 'discord',
    },
    {
      id: 'x',
      name: 'X / Twitter',
      url: 'https://x.com/',
      color: '#e7e9ea',
      icon: 'x',
    },
  ],

  about: {
    lore: [
      'Алина Соколова, виртуальная личность NeonWolfi, рождена в серверном царстве, где правят живые алгоритмы. Её аватар — неоновая волчица, выросшая в недрах киберпанк-города, и каждая её трансформация — это пиксельный бунт против серой реальности.',
      'С debut-а в феврале 2025 года NeonWolfi быстро завоевала ночные чаши стримеров и фанаты, подарив им хештег #ЛикующийХаос. Её стримы — это смесь хаотичного гейминга, живого арта и абсолютной магии, которую невозможно повторить.',
      'Сейчас волчица исследует глубины вымышленных миров, собирая арты для будущих историй и записывая музыку для своих зрителей. Каждая трансформация — это новый эпизод её цифровой биографии.',
    ],
    facts: [
      'Debut состоялся в далёкой киберночи — в прямом эфире.',
      'Играет так, как будто чекер смерти обожает её.',
      'Арт-конкурсы с фанатами проходят ежемесячно.',
      'Всеми любимые игры: Minecraft, Elden Ring, Valorant, Hollow Knight.',
      'Её крики для стримов уже услышали пол-мира.',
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
    email: 'business@neonwolfi.gg',
    managerTag: '#WolfPack_Manager',
  },
};
