/**
 * Worker-обработчик: GET /api/twitch-stats?channel=...
 *
 * Возвращает «пульс канала»: фолловеров, активность за последние 30 дней,
 * просмотры клипов и топ-3 категории. Использует общий App Access Token
 * из `twitch-api.ts`, поэтому не запрашивает токен повторно.
 */

import {
  twitchHelixGet,
  type TwitchApiEnv,
  type TwitchCredentials,
} from './twitch-api';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DECAPI_FOLLOWERS_URL = 'https://decapi.me/twitch/followcount';

interface HelixResponse<T> {
  data: T[];
  pagination?: {
    cursor?: string;
  };
}

interface HelixUser {
  id: string;
  login: string;
  display_name: string;
  created_at: string;
}

interface HelixFollowers {
  total: number;
  data: unknown[];
}

interface HelixVideo {
  id: string;
  created_at: string;
  published_at: string;
  duration: string;
  view_count: number;
  type: string;
}

interface HelixClip {
  id: string;
  game_id: string;
  view_count: number;
  created_at: string;
}

interface HelixGame {
  id: string;
  name: string;
}

export interface TwitchStatsCategory {
  name: string;
  percentage: number;
  count: number;
}

export interface TwitchStatsPayload {
  configured: true;
  source: 'twitch_api';
  followersTotal: number | null;
  streamsLast30Days: number;
  hoursLast30Days: number;
  avgStreamHours: number;
  totalClipViews: number;
  topCategories: TwitchStatsCategory[];
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'no-store');
  }

  return new Response(JSON.stringify(body), { ...init, headers });
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Разбирает Twitch-длительность вида `3h32m30s` в секунды. */
export function parseTwitchDurationSeconds(value: string): number {
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return 0;

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);

  return hours * 3600 + minutes * 60 + seconds;
}

/** Считает VOD-метрики только по записям, опубликованным за последние 30 дней. */
export function summarizeRecentVideos(videos: HelixVideo[], now = Date.now()): {
  streamsLast30Days: number;
  hoursLast30Days: number;
  avgStreamHours: number;
} {
  const cutoff = now - THIRTY_DAYS_MS;
  const recent = videos.filter((video) => {
    const timestamp = Date.parse(video.published_at || video.created_at);
    return Number.isFinite(timestamp) && timestamp >= cutoff;
  });

  const totalSeconds = recent.reduce(
    (sum, video) => sum + parseTwitchDurationSeconds(video.duration),
    0,
  );
  const hours = totalSeconds / 3600;

  return {
    streamsLast30Days: recent.length,
    hoursLast30Days: round1(hours),
    avgStreamHours: recent.length > 0 ? round1(hours / recent.length) : 0,
  };
}

/** Собирает топ-3 категории по количеству клипов и сумму просмотров клипов. */
export function summarizeClips(clips: HelixClip[]): {
  totalClipViews: number;
  top: Array<{ gameId: string; count: number; percentage: number }>;
} {
  const totalClipViews = clips.reduce(
    (sum, clip) => sum + (clip.view_count || 0),
    0,
  );
  const counts = new Map<string, number>();

  for (const clip of clips) {
    if (!clip.game_id) continue;
    counts.set(clip.game_id, (counts.get(clip.game_id) ?? 0) + 1);
  }

  const totalClips = clips.length;
  const top = [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 3)
    .map(([gameId, count]) => ({
      gameId,
      count,
      percentage: totalClips > 0 ? round1((count / totalClips) * 100) : 0,
    }));

  return { totalClipViews, top };
}

async function fetchFollowerCountFallback(channel: string): Promise<number | null> {
  try {
    const response = await fetch(
      `${DECAPI_FOLLOWERS_URL}/${encodeURIComponent(channel)}`,
      {
        cache: 'no-store',
        headers: { Accept: 'text/plain' },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) return null;

    const text = (await response.text()).trim().replace(/[,\s]/g, '');
    const total = Number(text);
    return Number.isFinite(total) && total >= 0 ? Math.floor(total) : null;
  } catch (error) {
    console.warn('[twitch-stats] decapi followcount недоступен:', error);
    return null;
  }
}

/**
 * Helix /channels/followers требует user access token с
 * moderator:read:followers. У Worker-а есть только App Access Token, поэтому
 * сначала пробуем Helix (на случай будущих изменений/доп. токена), а затем
 * берём публичный счётчик из decapi.me.
 */
async function fetchFollowersTotal(
  channel: string,
  broadcasterId: string,
  credentials: TwitchCredentials,
): Promise<number | null> {
  try {
    const response = await twitchHelixGet<HelixFollowers>(
      `/channels/followers?broadcaster_id=${encodeURIComponent(broadcasterId)}&first=1`,
      credentials,
      // 401 здесь означает не протухший токен, а отсутствие user-scope.
      // Не сбрасываем общий кэш App Access Token из-за ожидаемого отказа.
      { retryOnUnauthorized: false },
    );

    if (Number.isFinite(Number(response.total))) {
      return Math.max(0, Math.floor(Number(response.total)));
    }
  } catch (error) {
    console.warn(
      '[twitch-stats] Helix /channels/followers недоступен для App Access Token, используем decapi:',
      error,
    );
  }

  return fetchFollowerCountFallback(channel);
}

async function resolveGameNames(
  gameIds: string[],
  credentials: TwitchCredentials,
): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (gameIds.length === 0) return names;

  try {
    const query = gameIds
      .map((id) => `id=${encodeURIComponent(id)}`)
      .join('&');
    const response = await twitchHelixGet<HelixResponse<HelixGame>>(
      `/games?${query}`,
      credentials,
    );

    for (const game of response.data) {
      names.set(game.id, game.name);
    }
  } catch (error) {
    // Названия категорий — украшение, из-за них не роняем всю статистику.
    console.warn('[twitch-stats] Не удалось получить названия категорий:', error);
  }

  return names;
}

/**
 * Читает секреты Twitch прямо из `env` Worker-а в этом обработчике.
 *
 * Значения приводятся к строке и обрезаются: binding-и Cloudflare могут
 * прийти не строкой (например, plain vars из wrangler-конфига), и вызов
 * `.trim()` на нестроке бросал TypeError ещё до try/catch. Отсутствие
 * самого `env` тоже не должно ронять обработчик.
 */
function getStatsCredentials(env: TwitchApiEnv | undefined): TwitchCredentials | null {
  const read = (value: unknown): string => {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'bigint') {
      return String(value).trim();
    }
    return '';
  };

  const clientId = read(env?.TWITCH_CLIENT_ID);
  const clientSecret = read(env?.TWITCH_CLIENT_SECRET);

  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export async function handleTwitchStatsRequest(
  request: Request,
  env: TwitchApiEnv,
): Promise<Response> {
  const credentials = getStatsCredentials(env);

  if (!credentials) {
    return jsonResponse({
      configured: false,
      reason: 'missing_credentials',
      error: 'Не заданы TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET в окружении Worker-а',
    });
  }

  const url = new URL(request.url);
  const channel = (url.searchParams.get('channel') ?? '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();

  if (!/^[a-z0-9_]{1,25}$/.test(channel)) {
    return jsonResponse(
      {
        configured: false,
        reason: 'invalid_channel',
        error: 'Параметр channel должен содержать логин Twitch-канала',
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
      return jsonResponse({
        configured: false,
        reason: 'user_not_found',
        error: `Канал ${channel} не найден в Twitch`,
      });
    }

    const followersPromise = fetchFollowersTotal(channel, user.id, credentials);
    const videosParams = new URLSearchParams({
      user_id: user.id,
      type: 'archive',
      first: '20',
      sort: 'time',
    });
    const clipsParams = new URLSearchParams({
      broadcaster_id: user.id,
      first: '30',
    });

    // Саб-запросы не должны ронять весь «Пульс канала»: если один Helix-
    // эндпоинт недоступен, отдаём остальные метрики и нули по упавшему,
    // а не маскируем ошибку под `configured: false`.
    const [followersResult, videosResult, clipsResult] = await Promise.allSettled([
      followersPromise,
      twitchHelixGet<HelixResponse<HelixVideo>>(
        `/videos?${videosParams.toString()}`,
        credentials,
      ),
      twitchHelixGet<HelixResponse<HelixClip>>(
        `/clips?${clipsParams.toString()}`,
        credentials,
      ),
    ]);

    const followersTotal =
      followersResult.status === 'fulfilled' ? followersResult.value : null;
    if (followersResult.status === 'rejected') {
      console.warn('[twitch-stats] Не удалось получить фолловеров:', followersResult.reason);
    }

    let videosData: HelixVideo[] = [];
    if (videosResult.status === 'fulfilled') {
      videosData = videosResult.value.data ?? [];
    } else {
      console.warn('[twitch-stats] Не удалось получить VOD за 30 дней:', videosResult.reason);
    }

    let clipsData: HelixClip[] = [];
    if (clipsResult.status === 'fulfilled') {
      clipsData = clipsResult.value.data ?? [];
    } else {
      console.warn('[twitch-stats] Не удалось получить клипы:', clipsResult.reason);
    }

    const vodStats = summarizeRecentVideos(videosData);
    const clipStats = summarizeClips(clipsData);
    const gameNames = await resolveGameNames(
      clipStats.top.map((category) => category.gameId),
      credentials,
    );

    const topCategories = clipStats.top.map((category) => ({
      name: gameNames.get(category.gameId) ?? 'Другая категория',
      percentage: category.percentage,
      count: category.count,
    }));

    const payload: TwitchStatsPayload = {
      configured: true,
      source: 'twitch_api',
      followersTotal,
      streamsLast30Days: vodStats.streamsLast30Days,
      hoursLast30Days: vodStats.hoursLast30Days,
      avgStreamHours: vodStats.avgStreamHours,
      totalClipViews: clipStats.totalClipViews,
      topCategories,
    };

    return jsonResponse(payload, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    // Креды здесь уже есть (проверены выше): ошибка означает недоступность
    // Twitch API / токена, а не отсутствие настройки. Не маскируем её под
    // `configured: false` без причины — фронтенд показывает `error`.
    console.error('[twitch-stats] Не удалось загрузить статистику Twitch:', error);
    return jsonResponse({
      configured: false,
      reason: 'twitch_api_error',
      error: error instanceof Error ? error.message : 'Неизвестная ошибка Twitch API',
    });
  }
}
