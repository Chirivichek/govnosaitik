import { vtuberConfig, type VTuberConfig } from '../data/vtuberConfig';
import { supabase } from './supabase';

const defaultSocialsById = new Map(
  vtuberConfig.socials.map((social) => [social.id, social]),
);

/** Достаёт логин канала из ссылки на Twitch, если он не задан отдельно. */
function extractTwitchChannel(socials: VTuberConfig['socials']): string | null {
  const twitchSocial = socials.find(
    (social) => social.id === 'twitch' || social.icon === 'twitch',
  );
  if (!twitchSocial) return null;

  try {
    const url = new URL(twitchSocial.url);
    const login = url.pathname.split('/').filter(Boolean)[0]?.replace(/^@/, '');
    return login || null;
  } catch {
    return null;
  }
}

/**
 * Аккуратно склеивает данные из Supabase с дефолтными значениями.
 * Если в базе нет какого-то поля (или запись пустая) — подставляется
 * соответствующее значение из vtuberConfig.ts.
 */
export function withFallback(partial?: Partial<VTuberConfig> | null): VTuberConfig {
  if (!partial) return vtuberConfig;

  // Соцсети из старых сохранений могли не содержать поле description.
  // Дополняем их дефолтами по id, чтобы UI не получал undefined.
  const socials = (partial.socials ?? vtuberConfig.socials).map((social) => {
    const defaults = defaultSocialsById.get(social.id);
    const merged = { ...(defaults ?? social), ...social };
    return { ...merged, description: merged.description ?? '' };
  });

  const gallery = (partial.gallery ?? vtuberConfig.gallery).map((item) => ({
    ...item,
    title: item.title ?? 'Без названия',
    description: item.description ?? '',
    imageUrl: item.imageUrl ?? '',
  }));

  // Старые сохранения не знают о донатах — подставляем моковые панели.
  const donations = (partial.donations ?? vtuberConfig.donations).map((item) => ({
    ...item,
    title: item.title ?? 'Без названия',
    description: item.description ?? '',
    imageUrl: item.imageUrl ?? '',
    url: item.url ?? '',
  }));

  // Старые сохранения не содержат twitch: берём канал из ссылки на Twitch
  // и дополняем настройки значениями по умолчанию.
  const defaultTwitch = vtuberConfig.twitch ?? { channel: 'monstercat' };
  const socialTwitchChannel = extractTwitchChannel(socials);
  const twitch = {
    ...defaultTwitch,
    ...(partial.twitch ?? {}),
    channel:
      partial.twitch?.channel?.trim() || socialTwitchChannel || defaultTwitch.channel,
    forceLiveTest: partial.twitch?.forceLiveTest ?? defaultTwitch.forceLiveTest ?? false,
    liveAnnouncement:
      partial.twitch?.liveAnnouncement?.trim() ||
      defaultTwitch.liveAnnouncement ||
      'ЭФИР НАЧАЛСЯ! Залетаем на огонёк!',
  };

  return {
    profile: { ...vtuberConfig.profile, ...(partial.profile ?? {}) },
    socials,
    about: {
      lore: partial.about?.lore ?? vtuberConfig.about.lore,
      facts: partial.about?.facts ?? vtuberConfig.about.facts,
      traits: { ...vtuberConfig.about.traits, ...(partial.about?.traits ?? {}) },
    },
    schedule: partial.schedule ?? vtuberConfig.schedule,
    gallery,
    donations,
    contacts: { ...vtuberConfig.contacts, ...(partial.contacts ?? {}) },
    twitch,
  };
}

/**
 * Загружает запись id = 1 из таблицы site_content.
 * При любой проблеме (нет Supabase, нет сети, пустая таблица) возвращает
 * локальный fallback — сайт всегда остаётся рабочим.
 */
export async function fetchSiteContent(): Promise<VTuberConfig> {
  if (!supabase) return vtuberConfig;

  try {
    const { data, error } = await supabase
      .from('site_content')
      .select('data')
      .eq('id', 1)
      .maybeSingle();

    if (error) throw error;

    const remote = (data?.data ?? null) as Partial<VTuberConfig> | null;
    return withFallback(remote);
  } catch (error) {
    console.warn(
      '[site_content] Не удалось загрузить данные из Supabase — используем локальный fallback:',
      error,
    );
    return vtuberConfig;
  }
}
