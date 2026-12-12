import type { ManualClip, ManualVod } from '../data/vtuberConfig';

export type ClipPeriod = 'week' | 'month' | 'all';

export const clipPeriodOptions: Array<{ id: ClipPeriod; label: string }> = [
  { id: 'week', label: 'За неделю' },
  { id: 'month', label: 'За месяц' },
  { id: 'all', label: 'За всё время' },
];

export type MediaSource = 'twitch_api' | 'manual';

/** Нормализованный клип для отображения на странице `/stream`. */
export interface MediaClip {
  key: string;
  id: string;
  clipId: string;
  title: string;
  views: number;
  date: string;
  author: string;
  category: string;
  thumbnailUrl: string;
  durationSeconds: number;
  url: string;
  source: MediaSource;
}

/** Нормализованная запись стрима (VOD) для отображения на `/stream`. */
export interface MediaVod {
  key: string;
  id: string;
  videoId: string;
  title: string;
  views: number;
  date: string;
  duration: string;
  category: string;
  thumbnailUrl: string;
  url: string;
  source: MediaSource;
}

/** Клип в ответе `/api/twitch-media` (до добавления локального ключа/источника). */
export interface RemoteClip {
  id?: string;
  clipId: string;
  title?: string;
  views?: number;
  date?: string;
  author?: string;
  category?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  url?: string;
}

/** VOD в ответе `/api/twitch-media`. */
export interface RemoteVod {
  id?: string;
  videoId: string;
  title?: string;
  views?: number;
  date?: string;
  duration?: string;
  category?: string;
  thumbnailUrl?: string;
  url?: string;
}

/** Ответ Cloudflare Pages Function. */
export interface RemoteTwitchMedia {
  configured?: boolean;
  source?: 'twitch_api' | 'fallback';
  topClip?: RemoteClip | null;
  clips?: RemoteClip[];
  latestVod?: RemoteVod | null;
  pastVods?: RemoteVod[];
  error?: string;
}

export interface TwitchMediaShowcaseData {
  topClip: MediaClip | null;
  /** Для выбранного периода клипов не нашлось — показан лучший за всё время. */
  topClipIsPeriodFallback: boolean;
  clips: MediaClip[];
  latestVod: MediaVod | null;
  pastVods: MediaVod[];
  usingTwitchApi: boolean;
  apiConfigured: boolean;
}

interface BuildShowcaseOptions {
  remote: RemoteTwitchMedia | null;
  period: ClipPeriod;
  manualClips: ManualClip[];
  manualVods: ManualVod[];
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FRESH_CLIPS = 9;
const MAX_PAST_VODS = 9;

const mediaDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const viewsFormatter = new Intl.NumberFormat('ru-RU');

/** Достаёт слаг клипа из ссылки Twitch или возвращает введённое значение. */
export function extractClipSlug(value: string): string {
  const raw = value.trim();
  if (!raw) return '';

  const candidate =
    /^[a-z][a-z\d+.-]*:\/\//i.test(raw) || raw.includes('.')
      ? /^[a-z][a-z\d+.-]*:\/\//i.test(raw)
        ? raw
        : `https://${raw}`
      : raw;

  if (candidate !== raw || raw.includes('/')) {
    try {
      const url = new URL(candidate);
      const parts = url.pathname.split('/').filter(Boolean);

      if (url.hostname.endsWith('clips.twitch.tv')) {
        return parts[0] ?? '';
      }

      const clipIndex = parts.findIndex((part) => part.toLowerCase() === 'clip');
      if (clipIndex >= 0) return parts[clipIndex + 1] ?? '';

      // В поле клипа по ошибке вставили ссылку на VOD — не превращаем
      // сегмент `/videos` в несуществующий ID клипа.
      if (parts.some((part) => part.toLowerCase() === 'videos')) return '';

      return parts[0] ?? '';
    } catch {
      // Ниже попробуем вытащить последний сегмент как обычную строку.
    }
  }

  return raw.split('/').filter(Boolean).pop()?.replace(/[?#].*$/, '') ?? '';
}

/** Достаёт числовой ID видео из ссылки Twitch или возвращает введённое значение. */
export function extractVideoId(value: string): string {
  const raw = value.trim();
  if (!raw) return '';

  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const url = new URL(candidate);
    const parts = url.pathname.split('/').filter(Boolean);
    const videoIndex = parts.findIndex((part) => part.toLowerCase() === 'videos');
    if (videoIndex >= 0) {
      const videoId = parts[videoIndex + 1] ?? '';
      if (/^\d+$/.test(videoId)) return videoId;
    }
    const numeric = parts.find((part) => /^\d+$/.test(part));
    if (numeric) return numeric;
  } catch {
    // Ниже — обычная строка или ID без URL.
  }

  return raw.match(/\d{5,}/)?.[0] ?? raw.replace(/[^\d]/g, '');
}

/** Подставляет размеры в шаблонный URL превью Twitch. */
export function normalizeThumbnailUrl(
  value: string | undefined,
  width = 640,
  height = 360,
): string {
  if (!value) return '';
  return value
    .replace(/%\{width\}/g, String(width))
    .replace(/%\{height\}/g, String(height))
    .replace(/\{width\}/g, String(width))
    .replace(/\{height\}/g, String(height));
}

export function getPeriodStart(period: ClipPeriod): Date | null {
  if (period === 'all') return null;
  return new Date(Date.now() - (period === 'week' ? WEEK_MS : MONTH_MS));
}

export function isDateInPeriod(date: string, period: ClipPeriod): boolean {
  if (period === 'all') return true;
  const start = getPeriodStart(period);
  if (!start) return true;
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) && timestamp >= start.getTime();
}

export function formatMediaDate(date: string): string {
  const timestamp = Date.parse(date);
  if (!Number.isFinite(timestamp)) return 'Дата не указана';
  return mediaDateFormatter.format(new Date(timestamp));
}

export function formatMediaViews(views: number): string {
  const safeViews = Number.isFinite(views) ? Math.max(0, Math.round(views)) : 0;
  const abs = Math.abs(safeViews);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'просмотр'
      : mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)
        ? 'просмотра'
        : 'просмотров';

  return `${viewsFormatter.format(safeViews)} ${word}`;
}

function timestampOf(date: string): number {
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function dedupeBy<T>(items: T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  const result: T[] = [];

  for (const item of items) {
    const key = getKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
}

function normalizeRemoteClip(clip: RemoteClip | null | undefined): MediaClip | null {
  if (!clip) return null;
  const clipId = extractClipSlug(clip.clipId);
  if (!clipId) return null;

  const views = Number(clip.views);

  return {
    key: `twitch:clip:${clipId}`,
    id: clip.id || clipId,
    clipId,
    title: clip.title?.trim() || 'Клип Twitch',
    views: Number.isFinite(views) ? views : 0,
    date: clip.date ?? '',
    author: clip.author?.trim() || 'Twitch',
    category: clip.category?.trim() || '',
    thumbnailUrl: normalizeThumbnailUrl(clip.thumbnailUrl),
    durationSeconds: Number.isFinite(Number(clip.durationSeconds))
      ? Number(clip.durationSeconds)
      : 0,
    url: clip.url?.trim() || `https://clips.twitch.tv/${clipId}`,
    source: 'twitch_api',
  };
}

function normalizeManualClip(clip: ManualClip): MediaClip | null {
  const clipId = extractClipSlug(clip.clipId);
  if (!clipId) return null;

  const views = Number(clip.views);

  return {
    key: `manual:clip:${clip.id || clipId}`,
    id: clip.id || clipId,
    clipId,
    title: clip.title.trim() || 'Клип Twitch',
    views: Number.isFinite(views) ? views : 0,
    date: clip.date ?? '',
    author: clip.author?.trim() || 'Автор не указан',
    category: clip.category?.trim() || '',
    thumbnailUrl: normalizeThumbnailUrl(clip.thumbnailUrl),
    durationSeconds: Number.isFinite(Number(clip.durationSeconds))
      ? Number(clip.durationSeconds)
      : 0,
    url: `https://clips.twitch.tv/${clipId}`,
    source: 'manual',
  };
}

function normalizeRemoteVod(vod: RemoteVod | null | undefined): MediaVod | null {
  if (!vod) return null;
  const videoId = extractVideoId(vod.videoId);
  if (!videoId) return null;

  const views = Number(vod.views);

  return {
    key: `twitch:vod:${videoId}`,
    id: vod.id || videoId,
    videoId,
    title: vod.title?.trim() || 'Запись стрима',
    views: Number.isFinite(views) ? views : 0,
    date: vod.date ?? '',
    duration: vod.duration?.trim() || '—',
    category: vod.category?.trim() || '',
    thumbnailUrl: normalizeThumbnailUrl(vod.thumbnailUrl),
    url: vod.url?.trim() || `https://www.twitch.tv/videos/${videoId}`,
    source: 'twitch_api',
  };
}

function normalizeManualVod(vod: ManualVod): MediaVod | null {
  const videoId = extractVideoId(vod.videoId);
  if (!videoId) return null;

  const views = Number(vod.views);

  return {
    key: `manual:vod:${vod.id || videoId}`,
    id: vod.id || videoId,
    videoId,
    title: vod.title.trim() || 'Запись стрима',
    views: Number.isFinite(views) ? views : 0,
    date: vod.date ?? '',
    duration: vod.duration?.trim() || '—',
    category: vod.category?.trim() || '',
    thumbnailUrl: normalizeThumbnailUrl(vod.thumbnailUrl),
    url: `https://www.twitch.tv/videos/${videoId}`,
    source: 'manual',
  };
}

function bestByViews(clips: MediaClip[]): MediaClip | null {
  return [...clips].sort((left, right) => right.views - left.views)[0] ?? null;
}

/**
 * Собирает финальную витрину: автоматические данные Twitch имеют приоритет,
 * ручные записи добавляются как закреплённые. Без API всё строится на ручных
 * данных; если за выбранный период клипов нет — показывается лучший за всё время.
 */
export function buildTwitchMediaShowcase({
  remote,
  period,
  manualClips,
  manualVods,
}: BuildShowcaseOptions): TwitchMediaShowcaseData {
  const remoteTopClip = normalizeRemoteClip(remote?.topClip);
  const remoteClips = (remote?.clips ?? [])
    .map((clip) => normalizeRemoteClip(clip))
    .filter((clip): clip is MediaClip => clip !== null);

  const manualClipItems = manualClips
    .map((clip) => normalizeManualClip(clip))
    .filter((clip): clip is MediaClip => clip !== null);

  const manualClipsInPeriod = manualClipItems.filter((clip) =>
    isDateInPeriod(clip.date, period),
  );

  let topClip = remoteTopClip;
  let topClipIsPeriodFallback = false;

  if (!topClip) {
    topClip = bestByViews(manualClipsInPeriod);

    if (!topClip && period !== 'all') {
      const allTimeTop = bestByViews(manualClipItems);
      if (allTimeTop) {
        topClip = allTimeTop;
        topClipIsPeriodFallback = true;
      }
    }
  }

  const freshClips = dedupeBy([...remoteClips, ...manualClipItems], (clip) => clip.clipId)
    .filter((clip) => clip.clipId !== topClip?.clipId)
    .sort((left, right) => timestampOf(right.date) - timestampOf(left.date))
    .slice(0, MAX_FRESH_CLIPS);

  const remoteVods = [
    normalizeRemoteVod(remote?.latestVod),
    ...(remote?.pastVods ?? []).map((vod) => normalizeRemoteVod(vod)),
  ].filter((vod): vod is MediaVod => vod !== null);

  const manualVodItems = manualVods
    .map((vod) => normalizeManualVod(vod))
    .filter((vod): vod is MediaVod => vod !== null);

  const allVods = dedupeBy([...remoteVods, ...manualVodItems], (vod) => vod.videoId).sort(
    (left, right) => timestampOf(right.date) - timestampOf(left.date),
  );

  return {
    topClip,
    topClipIsPeriodFallback,
    clips: freshClips,
    latestVod: allVods[0] ?? null,
    pastVods: allVods.slice(1, MAX_PAST_VODS + 1),
    usingTwitchApi: remote?.source === 'twitch_api',
    apiConfigured: remote?.configured === true,
  };
}
