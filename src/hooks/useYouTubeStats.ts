import { useEffect, useMemo, useState } from 'react';
import type { YoutubeSettings } from '../data/vtuberConfig';

/**
 * Слой данных YouTube-аналитики.
 *
 * Хук полностью изолирован от вёрстки: запрашивает
 * `/api/youtube-stats?handles=@main,@shorts`, нормализует ответ Worker-а
 * в типизированные данные по каждому каналу и суммарные показатели и
 * отдаёт их вместе со статусами загрузки/ошибки. Презентационные
 * компоненты (например, `YouTubeStatsSection`) получают только эти данные
 * как props — визуал можно менять, не трогая запросы.
 */

export type YoutubeChannelKind = 'main' | 'shorts' | 'generic';

export interface YoutubeChannelRequest {
  /** `@handle`, ссылка на канал или channel id `UC…`. */
  handle: string;
  /** Роль канала: основной/каверы, Shorts или без роли. */
  kind?: YoutubeChannelKind;
  /** Подпись для вкладок UI; без неё используется роль канала. */
  label?: string;
}

export interface YoutubeVideo {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  publishedAt: string;
  durationSeconds: number;
  /** true, если длительность <= 60 секунд (вертикальный Shorts). */
  isShort: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
}

export interface YoutubeChannelStats {
  handle: string;
  channelId: string;
  title: string;
  description: string;
  avatarUrl: string;
  url: string;
  subscriberCount: number | null;
  totalViewCount: number;
  videoCount: number;
  videos: YoutubeVideo[];
  avgViews: number;
  avgLikes: number;
  /** (лайки + комментарии) / просмотры по выборке, в процентах. */
  engagementRate: number;
  shortsCount: number;
  longVideosCount: number;
  error: string | null;
  /** Роль и подпись приходят из запроса (конфига), а не с бэкенда. */
  kind: YoutubeChannelKind;
  label: string;
}

export interface YoutubeTotals {
  subscriberCount: number | null;
  totalViewCount: number;
  videoCount: number;
  channelsCount: number;
  avgViews: number;
  avgLikes: number;
  engagementRate: number;
}

export interface YoutubeStatsData {
  channels: YoutubeChannelStats[];
  totals: YoutubeTotals;
}

export interface UseYouTubeStatsResult {
  data: YoutubeStatsData | null;
  channels: YoutubeChannelStats[];
  totals: YoutubeTotals | null;
  loading: boolean;
  /** true, если endpoint вернул полноценную статистику. */
  configured: boolean;
  error: string | null;
}

const emptyTotals = (channelsCount = 0): YoutubeTotals => ({
  subscriberCount: null,
  totalViewCount: 0,
  videoCount: 0,
  channelsCount,
  avgViews: 0,
  avgLikes: 0,
  engagementRate: 0,
});

/** Нормализует handle/ссылку/UC-id — зеркалит логику Worker-а. */
export function normalizeYouTubeHandleInput(raw: string): string {
  const value = raw.trim();
  if (!value) return '';

  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const segments = url.pathname.split('/').filter(Boolean);
      const channelIndex = segments.indexOf('channel');
      const segment = channelIndex >= 0 ? segments[channelIndex + 1] : segments[0];
      if (segment) return normalizeYouTubeHandleInput(segment);
      return value;
    } catch {
      return value;
    }
  }

  if (/^UC[\w-]{20,}$/i.test(value)) return value;
  return value.startsWith('@') ? value : `@${value}`;
}

export const KIND_LABELS: Record<YoutubeChannelKind, string> = {
  main: 'Каверы и видео',
  shorts: 'Shorts',
  generic: 'Канал',
};

function kindForIndex(index: number, total: number): YoutubeChannelKind {
  if (total === 2) return index === 0 ? 'main' : 'shorts';
  return total === 1 ? 'generic' : 'generic';
}

/**
 * Собирает запросы каналов из настроек конфига (админка/Supabase):
 * основной канал (каверы) — первым, канал Shorts — вторым. Пустые
 * значения пропускаются, дубликаты схлопываются.
 */
export function youtubeChannelRequestsFromSettings(
  settings: YoutubeSettings | undefined,
): YoutubeChannelRequest[] {
  if (!settings) return [];

  const candidates: Array<{ raw: string | undefined; kind: YoutubeChannelKind }> = [
    { raw: settings.mainChannel, kind: 'main' },
    { raw: settings.shortsChannel, kind: 'shorts' },
  ];

  const seen = new Set<string>();
  const requests: YoutubeChannelRequest[] = [];
  for (const candidate of candidates) {
    const handle = normalizeYouTubeHandleInput(candidate.raw ?? '');
    if (!handle || seen.has(handle)) continue;
    seen.add(handle);
    requests.push({
      handle,
      kind: candidate.kind,
      label: KIND_LABELS[candidate.kind],
    });
  }
  return requests;
}

/** Приводит строки или объекты запросов к единому виду с ролями по позиции. */
export function normalizeChannelRequests(
  input: ReadonlyArray<string | YoutubeChannelRequest>,
): YoutubeChannelRequest[] {
  const seen = new Set<string>();
  const requests: YoutubeChannelRequest[] = [];

  input.forEach((item) => {
    const rawHandle = typeof item === 'string' ? item : item.handle;
    const handle = normalizeYouTubeHandleInput(rawHandle ?? '');
    if (!handle || seen.has(handle)) return;
    seen.add(handle);

    const kind =
      typeof item === 'object' && item.kind
        ? item.kind
        : kindForIndex(requests.length, input.length);
    const label =
      (typeof item === 'object' && item.label?.trim()) || KIND_LABELS[kind];
    requests.push({ handle, kind, label });
  });

  return requests;
}

function nonNegativeNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function nullableCount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseVideo(value: unknown): YoutubeVideo | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== 'string' || !record.id) return null;

  const durationSeconds = Math.floor(nonNegativeNumber(record.durationSeconds));
  return {
    id: record.id,
    title: typeof record.title === 'string' && record.title ? record.title : 'Без названия',
    url:
      typeof record.url === 'string' && record.url
        ? record.url
        : `https://www.youtube.com/watch?v=${record.id}`,
    thumbnailUrl: typeof record.thumbnailUrl === 'string' ? record.thumbnailUrl : '',
    publishedAt: typeof record.publishedAt === 'string' ? record.publishedAt : '',
    durationSeconds,
    // Сервер уже проставил флаг по длительности; если пришёл только
    // durationSeconds (старый кэш) — пересчитываем по тем же 60 секундам.
    isShort:
      typeof record.isShort === 'boolean'
        ? record.isShort
        : durationSeconds > 0 && durationSeconds <= 60,
    viewCount: Math.floor(nonNegativeNumber(record.viewCount)),
    likeCount: Math.floor(nonNegativeNumber(record.likeCount)),
    commentCount: Math.floor(nonNegativeNumber(record.commentCount)),
  };
}

function parseChannel(
  value: unknown,
  request: YoutubeChannelRequest | undefined,
  index: number,
): YoutubeChannelStats {
  const record = asRecord(value) ?? {};
  const videos = Array.isArray(record.videos)
    ? record.videos.map(parseVideo).filter((v): v is YoutubeVideo => v !== null)
    : [];

  // Средние пересчитываем по факту полученных видео, если сервер не прислал.
  const count = videos.length;
  const totalViews = videos.reduce((sum, v) => sum + v.viewCount, 0);
  const totalLikes = videos.reduce((sum, v) => sum + v.likeCount, 0);
  const totalComments = videos.reduce((sum, v) => sum + v.commentCount, 0);

  const kind = request?.kind ?? 'generic';

  return {
    handle:
      typeof record.handle === 'string' && record.handle
        ? record.handle
        : (request?.handle ?? ''),
    channelId: typeof record.channelId === 'string' ? record.channelId : '',
    title:
      typeof record.title === 'string' && record.title
        ? record.title
        : (request?.handle ?? `Канал ${index + 1}`),
    description: typeof record.description === 'string' ? record.description : '',
    avatarUrl: typeof record.avatarUrl === 'string' ? record.avatarUrl : '',
    url: typeof record.url === 'string' ? record.url : '',
    subscriberCount: nullableCount(record.subscriberCount),
    totalViewCount: Math.floor(nonNegativeNumber(record.totalViewCount)),
    videoCount: Math.floor(nonNegativeNumber(record.videoCount)),
    videos,
    avgViews:
      typeof record.avgViews === 'number' && Number.isFinite(record.avgViews)
        ? Math.round(nonNegativeNumber(record.avgViews))
        : count > 0
          ? Math.round(totalViews / count)
          : 0,
    avgLikes:
      typeof record.avgLikes === 'number' && Number.isFinite(record.avgLikes)
        ? Math.round(nonNegativeNumber(record.avgLikes))
        : count > 0
          ? Math.round(totalLikes / count)
          : 0,
    engagementRate:
      typeof record.engagementRate === 'number' && Number.isFinite(record.engagementRate)
        ? nonNegativeNumber(record.engagementRate)
        : totalViews > 0
          ? ((totalLikes + totalComments) / totalViews) * 100
          : 0,
    shortsCount: Math.floor(nonNegativeNumber(record.shortsCount, videos.filter((v) => v.isShort).length)),
    longVideosCount: Math.floor(
      nonNegativeNumber(record.longVideosCount, videos.filter((v) => !v.isShort).length),
    ),
    error: typeof record.error === 'string' && record.error ? record.error : null,
    kind,
    label: request?.label ?? KIND_LABELS[kind],
  };
}

function parseTotals(value: unknown, channels: YoutubeChannelStats[]): YoutubeTotals {
  const record = asRecord(value);
  if (!record) {
    // Фолбэк: суммарное считаем сами из каналов.
    const ok = channels.filter((channel) => channel.channelId);
    const allVideos = channels.flatMap((channel) => channel.videos);
    const totalViews = allVideos.reduce((sum, v) => sum + v.viewCount, 0);
    const totalLikes = allVideos.reduce((sum, v) => sum + v.likeCount, 0);
    const totalComments = allVideos.reduce((sum, v) => sum + v.commentCount, 0);
    return {
      subscriberCount:
        ok.length === 0 || ok.some((channel) => channel.subscriberCount === null)
          ? null
          : ok.reduce((sum, c) => sum + (c.subscriberCount ?? 0), 0),
      totalViewCount: channels.reduce((sum, c) => sum + c.totalViewCount, 0),
      videoCount: channels.reduce((sum, c) => sum + c.videoCount, 0),
      channelsCount: ok.length,
      avgViews: allVideos.length > 0 ? Math.round(totalViews / allVideos.length) : 0,
      avgLikes: allVideos.length > 0 ? Math.round(totalLikes / allVideos.length) : 0,
      engagementRate:
        totalViews > 0 ? ((totalLikes + totalComments) / totalViews) * 100 : 0,
    };
  }

  return {
    subscriberCount: nullableCount(record.subscriberCount),
    totalViewCount: Math.floor(nonNegativeNumber(record.totalViewCount)),
    videoCount: Math.floor(nonNegativeNumber(record.videoCount)),
    channelsCount: Math.floor(
      nonNegativeNumber(record.channelsCount, channels.filter((c) => c.channelId).length),
    ),
    avgViews: Math.round(nonNegativeNumber(record.avgViews)),
    avgLikes: Math.round(nonNegativeNumber(record.avgLikes)),
    engagementRate: nonNegativeNumber(record.engagementRate),
  };
}

function parsePayload(
  payload: Record<string, unknown>,
  requests: YoutubeChannelRequest[],
): YoutubeStatsData {
  const rawChannels = Array.isArray(payload.channels) ? payload.channels : [];
  const channels = rawChannels.map((channel, index) =>
    parseChannel(channel, requests[index], index),
  );
  return { channels, totals: parseTotals(payload.totals, channels) };
}

/**
 * Загружает аналитику YouTube с `/api/youtube-stats` по списку каналов.
 * Ошибка или `configured: false` не ломают страницу: возвращаются пустые
 * данные и статус, компонент показывает заглушку.
 */
export function useYouTubeStats(
  input: ReadonlyArray<string | YoutubeChannelRequest>,
): UseYouTubeStatsResult {
  const requests = useMemo(() => normalizeChannelRequests(input), [input]);
  const requestKey = useMemo(
    () => requests.map((request) => `${request.kind}:${request.handle}`).join('|'),
    [requests],
  );

  const [data, setData] = useState<YoutubeStatsData | null>(null);
  const [loading, setLoading] = useState(requests.length > 0);
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (requests.length === 0) {
      setData(null);
      setLoading(false);
      setConfigured(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setData(null);
    setLoading(true);
    setConfigured(false);
    setError(null);

    const params = new URLSearchParams({
      handles: requests.map((request) => request.handle).join(','),
    });

    void fetch(`/api/youtube-stats?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          // 400 при пустом списке каналов — штатная заглушка, а не падение.
          let message = `HTTP ${response.status}`;
          try {
            const body = (await response.json()) as Record<string, unknown>;
            if (typeof body.error === 'string') message = body.error;
          } catch {
            // тело не JSON — оставляем HTTP-статус
          }
          throw new Error(message);
        }

        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('endpoint вернул не JSON (вероятно, SPA fallback)');
        }
        return (await response.json()) as unknown;
      })
      .then((payload) => {
        if (!active) return;

        if (!payload || typeof payload !== 'object') {
          throw new Error('API вернул пустой ответ');
        }

        const record = payload as Record<string, unknown>;
        if (record.configured !== true) {
          setData(null);
          setConfigured(false);
          setError(
            typeof record.error === 'string'
              ? record.error
              : 'YouTube API не настроен или временно недоступен',
          );
          return;
        }

        setData(parsePayload(record, requests));
        setConfigured(true);
      })
      .catch((fetchError: unknown) => {
        if (!active || (fetchError as { name?: string }).name === 'AbortError') return;

        const message =
          fetchError instanceof Error ? fetchError.message : 'неизвестная ошибка';
        console.info(
          '[youtube-stats] Аналитика YouTube недоступна — показываем заглушки:',
          message,
        );
        setData(null);
        setConfigured(false);
        setError(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
    // requests пересобирается из input; ключ requestKey стабилен для тех же каналов.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  return {
    data,
    channels: data?.channels ?? [],
    totals: data?.totals ?? (requests.length > 0 ? emptyTotals(requests.length) : null),
    loading,
    configured,
    error,
  };
}
