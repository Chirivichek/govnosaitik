/**
 * Общий клиент Twitch Helix для Worker-а.
 *
 * App Access Token кэшируется в памяти isolate и используется всеми
 * API-обработчиками (`twitch-media`, `twitch-stats`). Для обычных запросов
 * 401 означает протухший токен: кэш сбрасывается и запрос повторяется один
 * раз. Для ожидаемых 401 (например, `/channels/followers` без user-scope)
 * повтор можно отключить через `retryOnUnauthorized`.
 */

export interface TwitchApiEnv {
  TWITCH_CLIENT_ID?: string;
  TWITCH_CLIENT_SECRET?: string;
}

export interface TwitchCredentials {
  clientId: string;
  clientSecret: string;
}

interface TwitchTokenCache {
  key: string;
  accessToken: string;
  expiresAt: number;
}

const TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const HELIX_URL = 'https://api.twitch.tv/helix';

let tokenCache: TwitchTokenCache | null = null;

/**
 * Единая точка чтения секретов Twitch из `env` Worker-а — используется
 * обоими обработчиками (`twitch-media` и `twitch-stats`) одинаково.
 *
 * Значения приводятся к строке и обрезаются: binding-и Cloudflare могут
 * прийти не строкой (например, plain vars из wrangler-конфига), и вызов
 * `.trim()` на нестроке бросал бы TypeError. Отсутствие самого `env`
 * тоже не должно ронять обработчик.
 */
export function getTwitchCredentials(
  env: TwitchApiEnv | undefined,
): TwitchCredentials | null {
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

async function getAppAccessToken(credentials: TwitchCredentials): Promise<string> {
  const { clientId, clientSecret } = credentials;
  const cacheKey = `${clientId}:${clientSecret}`;

  if (
    tokenCache &&
    tokenCache.key === cacheKey &&
    tokenCache.expiresAt > Date.now() + 10_000
  ) {
    return tokenCache.accessToken;
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  });

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    throw new Error(`Twitch token request failed: HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!payload.access_token) {
    throw new Error('Twitch token response has no access_token');
  }

  const expiresIn = Number(payload.expires_in) || 3600;
  tokenCache = {
    key: cacheKey,
    accessToken: payload.access_token,
    // Обновляем токен чуть заранее, чтобы не ловить 401 на границе жизни.
    expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000,
  };

  return payload.access_token;
}

export async function twitchHelixGet<T>(
  path: string,
  credentials: TwitchCredentials,
  options: { retryOnUnauthorized?: boolean } = {},
): Promise<T> {
  let accessToken = await getAppAccessToken(credentials);
  const retryOnUnauthorized = options.retryOnUnauthorized ?? true;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(`${HELIX_URL}${path}`, {
      headers: {
        'Client-Id': credentials.clientId,
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 401 && attempt === 0 && retryOnUnauthorized) {
      tokenCache = null;
      accessToken = await getAppAccessToken(credentials);
      continue;
    }

    if (!response.ok) {
      const details = (await response.text().catch(() => '')).slice(0, 300);
      throw new Error(
        `Twitch Helix request failed: HTTP ${response.status}${details ? ` — ${details}` : ''}`,
      );
    }

    return (await response.json()) as T;
  }

  throw new Error('Twitch Helix request failed after token refresh');
}
