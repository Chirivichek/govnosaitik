import type { TwitchApiEnv } from './twitch-api';
import { handleTwitchMediaRequest } from './twitch-media';
import { handleTwitchStatsRequest } from './twitch-stats';
import { handleYoutubeStatsRequest, type YoutubeApiEnv } from './youtube-stats';

interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env extends TwitchApiEnv, YoutubeApiEnv {
  ASSETS: AssetFetcher;
}

function jsonError(status: number, message: string, allow?: string): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  if (allow) headers.set('Allow', allow);

  return new Response(JSON.stringify({ error: message }), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/twitch-media' || pathname === '/api/twitch-media/') {
      if (request.method !== 'GET') {
        return jsonError(405, 'Method Not Allowed', 'GET');
      }

      return handleTwitchMediaRequest(request, env);
    }

    if (pathname === '/api/twitch-stats' || pathname === '/api/twitch-stats/') {
      if (request.method !== 'GET') {
        return jsonError(405, 'Method Not Allowed', 'GET');
      }

      return handleTwitchStatsRequest(request, env);
    }

    if (pathname === '/api/youtube-stats' || pathname === '/api/youtube-stats/') {
      if (request.method !== 'GET') {
        return jsonError(405, 'Method Not Allowed', 'GET');
      }

      return handleYoutubeStatsRequest(request, env);
    }

    // Всё остальное — статика из ./dist. Благодаря
    // not_found_handling: "single-page-application" этот же вызов отдаёт
    // index.html для прямых переходов на /gallery, /donate, /admin и другие
    // клиентские маршруты.
    return env.ASSETS.fetch(request);
  },
};
