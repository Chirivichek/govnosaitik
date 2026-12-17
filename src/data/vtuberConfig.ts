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
  /**
   * Медиа персонажа на главном экране: PNG/WebP/GIF/JPG рендерится `<img>`,
   * `.webm`/`.mp4` — зацикленным `<video>` (см. `HeroCharacterMedia`).
   * Лучше всего прозрачный PNG/WebP в полный рост.
   */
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
  /**
   * Цель по фолловерам для прогресс-бара; явный 0 — без цели.
   * Отсутствие в БД нормализуется в дефолт 5000 в `withFallback`.
   */
  followerGoal?: number;
  /** Подпись цели, например «Спешл-стрим на юбилей». */
  followerGoalLabel?: string;
}

/**
 * Ручная карточка клипа для витрины `/stream`.
 * Используется как fallback без Twitch API и как закреплённый контент
 * в дополнение к автоматическим данным.
 */
/**
 * Настройки YouTube-аналитики. У витуберши два канала: основной с каверами
 * и длинными видео и отдельный канал со Shorts. Каждый можно задать как
 * `@handle`, как полную ссылку на канал или как channel id (`UC…`).
 */
export interface YoutubeSettings {
  /** Основной канал (каверы, длинные видео): handle, ссылка или UC-id. */
  mainChannel?: string;
  /** Канал Shorts: handle, ссылка или UC-id. Пустая строка — канал не задан. */
  shortsChannel?: string;
}

export interface ManualClip {
  id: string;
  /** Twitch-слаг клипа или полная ссылка на клип. */
  clipId: string;
  title: string;
  views: number;
  /** Дата в ISO-формате или `YYYY-MM-DD`. */
  date: string;
  author?: string;
  category?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
}

/** Ручная карточка записи стрима (VOD) для витрины `/stream`. */
export interface ManualVod {
  id: string;
  /** ID Twitch-видео или полная ссылка на запись. */
  videoId: string;
  title: string;
  views: number;
  /** Дата в ISO-формате или `YYYY-MM-DD`. */
  date: string;
  /** Длительность в удобном для чтения виде, например `3:32:30`. */
  duration: string;
  category?: string;
  thumbnailUrl?: string;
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
  youtube?: YoutubeSettings;
  manualClips?: ManualClip[];
  manualVods?: ManualVod[];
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
    followerGoal: 5000,
    followerGoalLabel: 'Спешл-стрим на юбилей',
  },

  youtube: {
    // Основной канал берётся из ссылки YouTube выше. Канал Shorts задаётся
    // отдельно в админке — пока пустой, аналитика покажет только основной.
    mainChannel: '@neromorgaming517',
    shortsChannel: '',
  },

  // Закреплённые вручную клипы. Показываются без Twitch API, а при наличии
  // ключей дополняют автоматическую подборку. Заменить можно в админке.
  manualClips: [
    {
      id: 'clip-fish',
      clipId: 'FuriousGloriousWebHeyGuys-vWdN0_A0AJctBdXn',
      title: 'рыба',
      views: 43,
      date: '2026-12-06T00:24:28Z',
      author: 'NeromorWolfy',
      category: 'Far Far West',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/34c3b2c0-2746-4cb8-920b-db553c318830/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 60,
    },
    {
      id: 'clip-laugh',
      clipId: 'HotDarlingLaptopPraiseIt-rfbRO68wQ2W4DBaT',
      title: '🤣',
      views: 33,
      date: '2026-12-10T04:49:37Z',
      author: 'FARMmalchik_WolF',
      category: 'Just Chatting',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/0c100018-0475-4a66-a46c-6c5ab59a090a/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 23,
    },
    {
      id: 'clip-greeting',
      clipId: 'TrappedUnusualSeahorseAMPEnergyCherry-oAop3Eeeng86QKIA',
      title: 'особое приветствие',
      views: 28,
      date: '2026-12-08T02:34:18Z',
      author: '2gorlum',
      category: 'Art',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/4b2d36fd-6928-4551-845d-c1cfb2d178d3/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 10,
    },
    {
      id: 'clip-pikmi-hulk',
      clipId: 'ReliableBrainyTofuDancingBanana-95gDs_EyKJvFXVXz',
      title: 'Пикми халк',
      views: 25,
      date: '2026-12-08T05:35:58Z',
      author: 'FARMmalchik_WolF',
      category: 'Dub Together',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/114d85ed-728e-4a9a-a8c5-45d5123d56f4/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 58,
    },
    {
      id: 'clip-meeting',
      clipId: 'RelentlessInspiringDumplingsMikeHogu-PkxL7KmB8nT5Hdkw',
      title: 'встречу я блть пусть бушует блть',
      views: 20,
      date: '2026-12-11T05:08:32Z',
      author: 'soguushka',
      category: 'Just Chatting',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/9b23abf5-e4f7-4870-9354-e84058feb4e6/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 40,
    },
    {
      id: 'clip-ban-reason',
      clipId: 'RoundDeterminedTermiteOneHand-_ZiwzuZrWd7f8DRm',
      title: 'причина бана',
      views: 64,
      date: '2026-11-20T01:13:22Z',
      author: 'NeromorWolfy',
      category: 'Just Chatting',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/a530b086-a872-4a78-80e2-5c8e48149747/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 30,
    },
    {
      id: 'clip-meow',
      clipId: 'HeadstrongRelievedSkirretKappaWealth-HdG7d6WWXfguicyM',
      title: 'Мяуни',
      views: 502,
      date: '2025-08-20T00:45:48Z',
      author: 'goose_goodos',
      category: 'Cat Bait',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/acc405bf-3eda-45b2-9166-53b2fff57d51/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 12,
    },
    {
      id: 'clip-pants',
      clipId: 'BlatantEncouragingCocoaPeoplesChamp-f_MUSKR7Hr1corkb',
      title: 'Украла штаны',
      views: 303,
      date: '2025-08-10T22:47:32Z',
      author: 'NeromorWolfy',
      category: 'PEAK',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/7c96bd1c-41ca-46e9-99eb-3b20778cb60d/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 40,
    },
    {
      id: 'clip-looking',
      clipId: 'HeadstrongSnappyBisonKreygasm-rXD2WGnw2-PzPtzz',
      title: 'на что сморишь?',
      views: 237,
      date: '2025-09-06T04:32:30Z',
      author: 'NeromorWolfy',
      category: 'Remnant II',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/twitch-video-assets/twitch-vap-video-assets-prod-us-west-2/97f56533-a3b7-4e53-bf88-1b2b4a81531d/landscape/thumb/thumb-0000000000-1920x1080.jpg',
      durationSeconds: 19,
    },
  ],

  // Записи стримов для ручного режима. При наличии Twitch API дубликаты
  // отбрасываются, а недостающие записи добавляются к автоматическим.
  manualVods: [
    {
      id: 'vod-2955348758',
      videoId: '2955348758',
      title: '☆ пока я работаю, ты можешь отдохнуть ☆ !funpay',
      views: 1678,
      date: '2026-12-11T03:44:23Z',
      duration: '3:32:30',
      category: 'Dub Together',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/cf_vods/d2nvs31859zcd8/d6f732460357754de53b_neromorwolfy_320225019351_1796960658//thumb/thumb0-640x360.jpg',
    },
    {
      id: 'vod-2954478976',
      videoId: '2954478976',
      title: '☆ пока я работаю, ты можешь отдохнуть ☆ !funpay',
      views: 1319,
      date: '2026-12-10T04:45:39Z',
      duration: '2:06:10',
      category: 'Just Chatting',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/cf_vods/d2nvs31859zcd8/e3df6076450ff43f0d65_neromorwolfy_318830770136_1796877934//thumb/thumb0-640x360.jpg',
    },
    {
      id: 'vod-2953394451',
      videoId: '2953394451',
      title: '☆ я тебя могну ☆ !funpay',
      views: 3037,
      date: '2026-12-09T01:00:26Z',
      duration: '7:48:00',
      category: 'Yunyun Syndrome!?: Rhythm Psychosis',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/cf_vods/d2nvs31859zcd8/e0ccab4cefe49f7d2325_neromorwolfy_318820544088_1796778021//thumb/thumb0-640x360.jpg',
    },
    {
      id: 'vod-2952532026',
      videoId: '2952532026',
      title: '☆ я тебя могну ☆ !funpay',
      views: 1691,
      date: '2026-12-08T01:59:22Z',
      duration: '4:56:10',
      category: 'Deadlock',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/cf_vods/d2nvs31859zcd8/acb9277d5984e5270ebf_neromorwolfy_320190705751_1796695158//thumb/thumb0-640x360.jpg',
    },
    {
      id: 'vod-2949438659',
      videoId: '2949438659',
      title: '☆ здесь тебя не обидят ☆ !funpay',
      views: 2020,
      date: '2026-12-05T01:00:08Z',
      duration: '5:11:40',
      category: 'Just Chatting',
      thumbnailUrl:
        'https://static-cdn.jtvnw.net/cf_vods/d2nvs31859zcd8/8addf7a4e04c2dc2173c_neromorwolfy_320150946007_1796432403//thumb/thumb0-640x360.jpg',
    },
  ],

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
