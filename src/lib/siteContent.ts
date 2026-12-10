import { vtuberConfig, type VTuberConfig } from '../data/vtuberConfig';
import { supabase } from './supabase';

/**
 * Аккуратно склеивает данные из Supabase с дефолтными значениями.
 * Если в базе нет какого-то поля (или запись пустая) — подставляется
 * соответствующее значение из vtuberConfig.ts.
 */
export function withFallback(partial?: Partial<VTuberConfig> | null): VTuberConfig {
  if (!partial) return vtuberConfig;

  return {
    profile: { ...vtuberConfig.profile, ...(partial.profile ?? {}) },
    socials: partial.socials ?? vtuberConfig.socials,
    about: {
      lore: partial.about?.lore ?? vtuberConfig.about.lore,
      facts: partial.about?.facts ?? vtuberConfig.about.facts,
      traits: { ...vtuberConfig.about.traits, ...(partial.about?.traits ?? {}) },
    },
    schedule: partial.schedule ?? vtuberConfig.schedule,
    contacts: { ...vtuberConfig.contacts, ...(partial.contacts ?? {}) },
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
