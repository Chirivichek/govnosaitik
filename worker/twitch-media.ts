/**
 * Twitch API handler Worker-а: GET /api/twitch-media
 *
 * Параметры:
 *   channel — логин Twitch-канала;
 *   period  — week | month | all.
 *
 * Если в окружении заданы TWITCH_CLIENT_ID и TWITCH_CLIENT_SECRET, обработчик
 * получает App Access Token, кэширует его в памяти isolate и запрашивает
 * Helix /users, /clips и /videos. Без ключей возвращает configured: false
 * без ошибки 500 — фронтенд переходит на ручную витрину из VTuberConfig.
 */

import {
  getTwitchCredentials,
  twitchHelixGet,
  type TwitchApiEnv,
} from './twitch-api';

type ClipPeriod = 'week' | 'month' | 'all';

interface HelixUser {
  id: string;
  login: string;
  display_name: string;
}

interface HelixClip {
  id: string;
  url: string;
  embed_url: string;
  broadcaster_id: string;
  creator_id: string;
  creator_name: string;
  video_id: string;
  game_id: string;
  language: string;
  title: string;
  view_count: number;
  created_at: string;
  thumbnail_url: string;
  duration: number;
}

interface HelixVideo {
  id: string;
  user_id: string;
  user_login: string;
  user_name: string;
  title: string;
  description: string;
  created_at: string;
  published_at: string;
  url: string;
  thumbnail_url: string;
  viewable: string;
  view_count: number;
  language: string;
  type: string;
  duration: string;
}

interface HelixResponse<T> {
  data: T[];
  pagination?: {
    cursor?: string;
  };
}

interface MediaClipPayload {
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
}

interface MediaVodPayload {
  id: string;
  videoId: string;
  title: string;
  views: number;
  date: string;
  duration: string;
  category: string;
  thumbnailUrl: string;
  url: string;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'no-store');
  }

  return new Response(JSON.stringify(body), { ...init, headers });
}

function resolveThumbnail(value: string): string {
  return value
    .replace(/%\{width\}/g, '640')
    .replace(/%\{height\}/g, '360')
    .replace(/\{width\}/g, '640')
    .replace(/\{height\}/g, '360');
}

function formatTwitchDuration(value: string): string {
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return value;

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function mapClip(clip: HelixClip): MediaClipPayload {
  return {
    id: clip.id,
    clipId: clip.id,
    title: clip.title,
    views: clip.view_count,
    date: clip.created_at,
    author: clip.creator_name,
    // Helix /clips отдаёт только game_id, поэтому название категории
    // не подставляем, чтобы не показывать пользователю технический ID.
    category: '',
    thumbnailUrl: resolveThumbnail(clip.thumbnail_url),
    durationSeconds: Number.isFinite(Number(clip.duration)) ? Number(clip.duration) : 0,
    url: clip.url || `https://clips.twitch.tv/${clip.id}`,
  };
}

function mapVod(video: HelixVideo): MediaVodPayload {
  return {
    id: video.id,
    videoId: video.id,
    title: video.title,
    views: video.view_count,
    date: video.published_at || video.created_at,
    duration: formatTwitchDuration(video.duration),
    category: '',
    thumbnailUrl: resolveThumbnail(video.thumbnail_url),
    url: video.url || `https://www.twitch.tv/videos/${video.id}`,
  };
}

function periodWindow(period: ClipPeriod): { startedAt: string; endedAt: string } | null {
  if (period === 'all') return null;

  const endedAt = new Date();
  const offset = period === 'week' ? WEEK_MS : MONTH_MS;

  return {
    startedAt: new Date(endedAt.getTime() - offset).toISOString(),
    // Twitch по умолчанию ограничивает окно одной неделей от started_at,
    // поэтому для месячного периода обязательно передаём ended_at.
    endedAt: endedAt.toISOString(),
  };
}

export async function handleTwitchMediaRequest(
  request: Request,
  env: TwitchApiEnv,
): Promise<Response> {
  const credentials = getTwitchCredentials(env);

  if (!credentials) {
    return jsonResponse({ configured: false, source: 'fallback' });
  }

  const url = new URL(request.url);
  const channel = (url.searchParams.get('channel') ?? '').trim().toLowerCase();
  const rawPeriod = (url.searchParams.get('period') ?? 'all').toLowerCase();
  const period: ClipPeriod =
    rawPeriod === 'week' || rawPeriod === 'month' ? rawPeriod : 'all';

  if (!/^[a-z0-9_]{1,25}$/.test(channel)) {
    return jsonResponse(
      {
        configured: true,
        source: 'fallback',
        error: 'Параметр channel должен содержать логин Twitch-канала',
        topClip: null,
        clips: [],
        latestVod: null,
        pastVods: [],
      },
      { status: 400 },
    );
  }

  try {
    const users = await twitchHelixGet<HelixResponse<HelixUser>>(
      `/users?login=${encodeURIComponent(channel)}`,
      credentials,
    );
    const user = users.data[0];

    if (!user) {
      return jsonResponse(
        {
          configured: true,
          source: 'twitch_api',
          channel,
          period,
          topClip: null,
          clips: [],
          latestVod: null,
          pastVods: [],
        },
        { headers: { 'Cache-Control': 'public, max-age=120' } },
      );
    }

    const clipsParams = new URLSearchParams({
      broadcaster_id: user.id,
      first: '20',
    });
    const window = periodWindow(period);
    if (window) {
      clipsParams.set('started_at', window.startedAt);
      clipsParams.set('ended_at', window.endedAt);
    }

    const videosParams = new URLSearchParams({
      user_id: user.id,
      type: 'archive',
      first: '10',
      sort: 'time',
    });

    const [clipsResponse, videosResponse] = await Promise.all([
      twitchHelixGet<HelixResponse<HelixClip>>(
        `/clips?${clipsParams.toString()}`,
        credentials,
      ),
      twitchHelixGet<HelixResponse<HelixVideo>>(
        `/videos?${videosParams.toString()}`,
        credentials,
      ),
    ]);

    // Helix не сортирует клипы по просмотрам — делаем это сами.
    const clips = clipsResponse.data
      .map(mapClip)
      .sort((left, right) => right.views - left.views);

    const vods = videosResponse.data
      .filter((video) => (video.viewable || 'public') === 'public')
      .map(mapVod)
      .sort(
        (left, right) =>
          Date.parse(right.date) - Date.parse(left.date),
      );

    return jsonResponse(
      {
        configured: true,
        source: 'twitch_api',
        channel,
        period,
        topClip: clips[0] ?? null,
        clips: clips.slice(1),
        latestVod: vods[0] ?? null,
        pastVods: vods.slice(1),
      },
      { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } },
    );
  } catch (error) {
    console.error('[twitch-media] Не удалось загрузить данные Twitch:', error);

    return jsonResponse(
      {
        configured: true,
        source: 'fallback',
        channel,
        period,
        topClip: null,
        clips: [],
        latestVod: null,
        pastVods: [],
        error: error instanceof Error ? error.message : 'Неизвестная ошибка Twitch API',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
