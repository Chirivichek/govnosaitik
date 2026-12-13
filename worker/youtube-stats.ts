/**
 * Worker-обработчик: GET /api/youtube-stats?handles=@channel1,@channel2
 *
 * Собирает аналитику по нескольким YouTube-каналам (основной/каверы и
 * отдельный канал Shorts) через YouTube Data API v3:
 * - `channels.list` — канал по handle/ID: название, аватар, подписчики,
 *   общие просмотры, число видео и uploads-плейлист (1 единица квоты);
 * - `playlistItems.list` — последние видео из uploads-плейлиста;
 * - `videos.list?part=snippet,statistics,contentDetails` — детали роликов.
 *
 * Каналы обрабатываются параллельно через Promise.allSettled: ошибка по
 * одному каналу не ломает остальные (ему возвращается заглушка с `error`).
 * Ответ кэшируется в Cache API на 30 минут. Без YOUTUBE_API_KEY эндпоинт
 * возвращает `200 { configured: false, reason: 'missing_credentials' }`.
 *
 * Ролик считается Shorts (`isShort`), если его длительность <= 60 секунд:
 * `contentDetails.duration` в ISO 8601 парсится здесь, на сервере, чтобы
 * фронтенд не пересчитывал длительности сам.
 */

export interface YoutubeApiEnv {
  YOUTUBE_API_KEY?: string;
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
  /** Нормализованный вход: `@handle` или channel id `UC…`. */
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
  /** Средние по фактически полученным видео (не по фиксированным 10). */
  avgViews: number;
  avgLikes: number;
  /** (лайки + комментарии) / просмотры по выборке, в процентах. */
  engagementRate: number;
  shortsCount: number;
  longVideosCount: number;
  error: string | null;
}

export interface YoutubeTotals {
  subscriberCount: number | null;
  totalViewCount: number;
  videoCount: number;
  channelsCount: number;
  /** Средние по всем полученным видео обоих каналов. */
  avgViews: number;
  avgLikes: number;
  engagementRate: number;
}

export interface YoutubeStatsPayload {
  configured: true;
  source: 'youtube_api';
  channels: YoutubeChannelStats[];
  totals: YoutubeTotals;
}

const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3';
const CACHE_TTL_SECONDS = 30 * 60;
const MAX_CHANNELS = 10;
const MAX_VIDEOS_PER_CHANNEL = 10;
const SHORT_MAX_SECONDS = 60;
const REQUEST_TIMEOUT_MS = 8000;

interface YoutubeChannelsResponse {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      description?: string;
      customUrl?: string;
      thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
    };
    statistics?: {
      subscriberCount?: string;
      viewCount?: string;
      videoCount?: string;
      hiddenSubscriberCount?: boolean;
    };
    contentDetails?: { relatedPlaylists?: { uploads?: string } };
  }>;
}

interface YoutubePlaylistItemsResponse {
  items?: Array<{ contentDetails?: { videoId?: string } }>;
}

interface YoutubeVideosResponse {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      publishedAt?: string;
      thumbnails?: {
        default?: { url?: string };
        medium?: { url?: string };
        high?: { url?: string };
      };
    };
    statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
    contentDetails?: { duration?: string };
  }>;
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(body), { ...init, headers });
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Читает API-ключ так же бережно, как креды Twitch: не-строки игнорируем. */
export function getYoutubeApiKey(env: YoutubeApiEnv | undefined): string | null {
  const key = env?.YOUTUBE_API_KEY;
  if (typeof key === 'string' && key.trim()) return key.trim();
  if (typeof key === 'number' || typeof key === 'bigint') return String(key).trim() || null;
  return null;
}

/**
 * Парсит ISO 8601 длительность (`PT1H2M3S`, `PT45S`, `P1DT2H`…) в секунды.
 * Невалидная/пустая строка даёт 0 (без падений и деления на мусор).
 */
export function parseIso8601DurationSeconds(value: string | undefined): number {
  if (!value) return 0;
  const match = value.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/,
  );
  if (!match) return 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

export function isShortDuration(durationSeconds: number): boolean {
  return durationSeconds > 0 && durationSeconds <= SHORT_MAX_SECONDS;
}

/**
 * Нормализует вход канала: `@handle|handle`, полную ссылку
 * (`youtube.com/@handle/videos`, `youtube.com/channel/UC…`, `youtu.be/…`)
 * или голый channel id `UC…` — к `@handle` либо `UC…`.
 */
export function normalizeYoutubeHandleInput(raw: string): string {
  const value = raw.trim();
  if (!value) return '';

  // Полная ссылка — достаём значимый сегмент пути.
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const segments = url.pathname.split('/').filter(Boolean);
      const channelIndex = segments.indexOf('channel');
      const idSegment =
        channelIndex >= 0 ? segments[channelIndex + 1] : segments[0];
      if (idSegment) return normalizeYoutubeHandleInput(idSegment);
      return value;
    } catch {
      return value;
    }
  }

  if (/^UC[\w-]{20,}$/i.test(value)) return value;
  return value.startsWith('@') ? value : `@${value}`;
}

function isChannelId(handle: string): boolean {
  return /^UC[\w-]{20,}$/i.test(handle);
}

function isValidHandle(handle: string): boolean {
  if (isChannelId(handle)) return true;
  return /^@[A-Za-z0-9._-]{3,100}$/.test(handle);
}

/** Разбирает `?handles=` в дедуплицированный список (потолок — MAX_CHANNELS). */
export function parseHandlesParam(raw: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const handles: string[] = [];
  for (const part of raw.split(',')) {
    const handle = normalizeYoutubeHandleInput(part);
    if (!handle || seen.has(handle)) continue;
    seen.add(handle);
    handles.push(handle);
    if (handles.length >= MAX_CHANNELS) break;
  }
  return handles;
}

function toCount(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

async function youtubeApiGet<T>(path: string, apiKey: string): Promise<T> {
  const separator = path.includes('?') ? '&' : '?';
  const response = await fetch(`${YOUTUBE_API_URL}/${path}${separator}key=${encodeURIComponent(apiKey)}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const details = (await response.text().catch(() => '')).slice(0, 300);
    throw new Error(
      `YouTube API request failed: HTTP ${response.status}${details ? ` — ${details}` : ''}`,
    );
  }
  return (await response.json()) as T;
}

interface VideoAggregates {
  avgViews: number;
  avgLikes: number;
  engagementRate: number;
  shortsCount: number;
  longVideosCount: number;
}

/** Средние и вовлечённость считаются по реальному числу видео (1..N). */
export function summarizeVideos(videos: YoutubeVideo[]): VideoAggregates {
  const count = videos.length;
  if (count === 0) {
    return { avgViews: 0, avgLikes: 0, engagementRate: 0, shortsCount: 0, longVideosCount: 0 };
  }

  const totalViews = videos.reduce((sum, v) => sum + v.viewCount, 0);
  const totalLikes = videos.reduce((sum, v) => sum + v.likeCount, 0);
  const totalComments = videos.reduce((sum, v) => sum + v.commentCount, 0);

  return {
    avgViews: Math.round(totalViews / count),
    avgLikes: Math.round(totalLikes / count),
    engagementRate: totalViews > 0 ? round2(((totalLikes + totalComments) / totalViews) * 100) : 0,
    shortsCount: videos.filter((v) => v.isShort).length,
    longVideosCount: videos.filter((v) => !v.isShort).length,
  };
}

function emptyChannel(handle: string, error: string | null): YoutubeChannelStats {
  return {
    handle,
    channelId: '',
    title: handle,
    description: '',
    avatarUrl: '',
    url: '',
    subscriberCount: null,
    totalViewCount: 0,
    videoCount: 0,
    videos: [],
    avgViews: 0,
    avgLikes: 0,
    engagementRate: 0,
    shortsCount: 0,
    longVideosCount: 0,
    error,
  };
}

async function fetchChannelVideos(
  uploadsPlaylistId: string,
  apiKey: string,
): Promise<YoutubeVideo[]> {
  const playlistParams = new URLSearchParams({
    part: 'contentDetails',
    playlistId: uploadsPlaylistId,
    maxResults: String(MAX_VIDEOS_PER_CHANNEL),
  });
  const playlist = await youtubeApiGet<YoutubePlaylistItemsResponse>(
    `playlistItems?${playlistParams.toString()}`,
    apiKey,
  );

  const videoIds = (playlist.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));
  if (videoIds.length === 0) return [];

  const videosParams = new URLSearchParams({
    part: 'snippet,statistics,contentDetails',
    id: videoIds.join(','),
  });
  const details = await youtubeApiGet<YoutubeVideosResponse>(
    `videos?${videosParams.toString()}`,
    apiKey,
  );

  // Порядок — как в uploads-плейлисте (свежие сверху), а не как ответил API.
  const byId = new Map((details.items ?? []).map((item) => [item.id, item]));
  const videos: YoutubeVideo[] = [];
  for (const id of videoIds) {
    const item = byId.get(id);
    if (!item) continue;
    const durationSeconds = parseIso8601DurationSeconds(item.contentDetails?.duration);
    videos.push({
      id: item.id,
      title: item.snippet?.title ?? 'Без названия',
      url: `https://www.youtube.com/watch?v=${item.id}`,
      thumbnailUrl:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        '',
      publishedAt: item.snippet?.publishedAt ?? '',
      durationSeconds,
      isShort: isShortDuration(durationSeconds),
      viewCount: toCount(item.statistics?.viewCount),
      likeCount: toCount(item.statistics?.likeCount),
      commentCount: toCount(item.statistics?.commentCount),
    });
  }
  return videos;
}

/** Один канал целиком; ошибки превращаются в заглушку с `error`, а не в throw. */
async function fetchChannel(handle: string, apiKey: string): Promise<YoutubeChannelStats> {
  if (!isValidHandle(handle)) {
    return emptyChannel(handle, `Некорректный handle канала: ${handle}`);
  }

  try {
    const selector = isChannelId(handle)
      ? `id=${encodeURIComponent(handle)}`
      : `forHandle=${encodeURIComponent(handle)}`;
    const channels = await youtubeApiGet<YoutubeChannelsResponse>(
      `channels?part=snippet,statistics,contentDetails&${selector}`,
      apiKey,
    );
    const channel = channels.items?.[0];
    if (!channel) {
      return emptyChannel(handle, `Канал ${handle} не найден в YouTube`);
    }

    const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
    let videos: YoutubeVideo[] = [];
    if (uploadsPlaylistId) {
      try {
        videos = await fetchChannelVideos(uploadsPlaylistId, apiKey);
      } catch (error) {
        // Канал найден, но ролики не отдались: статистика канала остаётся.
        console.warn(`[youtube-stats] Не удалось получить видео канала ${handle}:`, error);
      }
    }

    const summary = summarizeVideos(videos);
    const customUrl = channel.snippet?.customUrl;
    return {
      handle,
      channelId: channel.id,
      title: channel.snippet?.title ?? handle,
      description: channel.snippet?.description ?? '',
      avatarUrl:
        channel.snippet?.thumbnails?.medium?.url ??
        channel.snippet?.thumbnails?.default?.url ??
        '',
      url: customUrl
        ? `https://www.youtube.com/${customUrl.startsWith('@') ? customUrl : `@${customUrl}`}`
        : `https://www.youtube.com/channel/${channel.id}`,
      subscriberCount: channel.statistics?.hiddenSubscriberCount
        ? null
        : toCount(channel.statistics?.subscriberCount),
      totalViewCount: toCount(channel.statistics?.viewCount),
      videoCount: toCount(channel.statistics?.videoCount),
      videos,
      ...summary,
      error: null,
    };
  } catch (error) {
    console.warn(`[youtube-stats] Канал ${handle} недоступен:`, error);
    return emptyChannel(
      handle,
      error instanceof Error ? error.message : 'Ошибка YouTube API',
    );
  }
}

function summarizeTotals(channels: YoutubeChannelStats[]): YoutubeTotals {
  const ok = channels.filter((channel) => channel.channelId);
  const allVideos = channels.flatMap((channel) => channel.videos);
  const summary = summarizeVideos(allVideos);
  const hasHiddenSubscribers = ok.some((channel) => channel.subscriberCount === null);

  return {
    // Если хоть у одного канала подписчики скрыты, честная сумма неизвестна.
    subscriberCount:
      ok.length === 0 || hasHiddenSubscribers
        ? null
        : ok.reduce((sum, c) => sum + (c.subscriberCount ?? 0), 0),
    totalViewCount: channels.reduce((sum, c) => sum + c.totalViewCount, 0),
    videoCount: channels.reduce((sum, c) => sum + c.videoCount, 0),
    channelsCount: ok.length,
    avgViews: summary.avgViews,
    avgLikes: summary.avgLikes,
    engagementRate: summary.engagementRate,
  };
}

function getDefaultCache(): Cache | null {
  try {
    const cacheStorage = caches as CacheStorage & { default?: Cache };
    return cacheStorage.default ?? null;
  } catch {
    return null;
  }
}

export async function handleYoutubeStatsRequest(
  request: Request,
  env: YoutubeApiEnv,
): Promise<Response> {
  const apiKey = getYoutubeApiKey(env);
  if (!apiKey) {
    return jsonResponse({
      configured: false,
      reason: 'missing_credentials',
      error: 'Не задана YOUTUBE_API_KEY в окружении Worker-а',
    });
  }

  const url = new URL(request.url);
  const handles = parseHandlesParam(url.searchParams.get('handles'));
  if (handles.length === 0) {
    return jsonResponse(
      {
        configured: false,
        reason: 'no_channels',
        error: 'Параметр handles должен содержать хотя бы один канал: ?handles=@channel1,@channel2',
      },
      { status: 400 },
    );
  }

  // Cache API (30 минут): ключ — канонический URL с теми же handle-ами.
  const cache = getDefaultCache();
  const cacheKey = new Request(
    `https://youtube-stats.cache/api/youtube-stats?handles=${encodeURIComponent(handles.join(','))}`,
  );
  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    } catch (error) {
      console.warn('[youtube-stats] Cache API недоступен при чтении:', error);
    }
  }

  const settled = await Promise.allSettled(handles.map((handle) => fetchChannel(handle, apiKey)));
  const channels: YoutubeChannelStats[] = settled.map((result, index) => {
    if (result.status === 'fulfilled') return result.value;
    // fetchChannel сам не бросает, но страхуемся на случай регрессии.
    console.warn(`[youtube-stats] Канал ${handles[index]} упал:`, result.reason);
    return emptyChannel(
      handles[index],
      result.reason instanceof Error ? result.reason.message : 'Ошибка YouTube API',
    );
  });

  const payload: YoutubeStatsPayload = {
    configured: true,
    source: 'youtube_api',
    channels,
    totals: summarizeTotals(channels),
  };

  const response = jsonResponse(payload, {
    headers: {
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}, stale-while-revalidate=${CACHE_TTL_SECONDS}`,
    },
  });

  if (cache) {
    try {
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', `public, max-age=${CACHE_TTL_SECONDS}`);
      const cacheable = new Response(response.clone().body, {
        status: response.status,
        headers,
      });
      void cache.put(cacheKey, cacheable).catch((error) => {
        console.warn('[youtube-stats] Не удалось записать ответ в Cache API:', error);
      });
    } catch (error) {
      console.warn('[youtube-stats] Не удалось подготовить ответ для Cache API:', error);
    }
  }

  return response;
}
