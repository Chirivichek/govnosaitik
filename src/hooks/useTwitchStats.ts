import { useEffect, useState } from 'react';

export interface TwitchStatsCategory {
  name: string;
  percentage: number;
  count: number;
}

export interface TwitchStats {
  followersTotal: number | null;
  streamsLast30Days: number;
  hoursLast30Days: number;
  avgStreamHours: number;
  totalClipViews: number;
  topCategories: TwitchStatsCategory[];
}

export interface UseTwitchStatsResult {
  stats: TwitchStats | null;
  loading: boolean;
  /** true, если endpoint вернул полноценную статистику. */
  configured: boolean;
  error: string | null;
}

function nonNegativeNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function parseStats(payload: Record<string, unknown>): TwitchStats {
  const rawCategories = Array.isArray(payload.topCategories)
    ? payload.topCategories
    : [];

  return {
    followersTotal:
      payload.followersTotal === null || payload.followersTotal === undefined
        ? null
        : Math.floor(nonNegativeNumber(payload.followersTotal)),
    streamsLast30Days: Math.floor(nonNegativeNumber(payload.streamsLast30Days)),
    hoursLast30Days: nonNegativeNumber(payload.hoursLast30Days),
    avgStreamHours: nonNegativeNumber(payload.avgStreamHours),
    totalClipViews: Math.floor(nonNegativeNumber(payload.totalClipViews)),
    topCategories: rawCategories
      .filter(
        (category): category is Record<string, unknown> =>
          Boolean(category) && typeof category === 'object',
      )
      .map((category) => ({
        name:
          typeof category.name === 'string' && category.name.trim()
            ? category.name
            : 'Другая категория',
        percentage: Math.min(100, nonNegativeNumber(category.percentage)),
        count: Math.floor(nonNegativeNumber(category.count)),
      }))
      .slice(0, 3),
  };
}

/**
 * Загружает статистику канала с `/api/twitch-stats`.
 * Ошибка или `configured: false` не ломают страницу: компонент показывает
 * аккуратные заглушки и продолжает работать с локальным расписанием.
 */
export function useTwitchStats(channel: string): UseTwitchStatsResult {
  const [stats, setStats] = useState<TwitchStats | null>(null);
  const [loading, setLoading] = useState(Boolean(channel));
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!channel) {
      setStats(null);
      setLoading(false);
      setConfigured(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setStats(null);
    setLoading(true);
    setConfigured(false);
    setError(null);

    const params = new URLSearchParams({ channel });

    void fetch(`/api/twitch-stats?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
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
          setStats(null);
          setConfigured(false);
          setError(
            typeof record.error === 'string'
              ? record.error
              : 'Twitch API не настроен или временно недоступен',
          );
          return;
        }

        setStats(parseStats(record));
        setConfigured(true);
      })
      .catch((fetchError: unknown) => {
        if (!active || (fetchError as { name?: string }).name === 'AbortError') {
          return;
        }

        const message =
          fetchError instanceof Error ? fetchError.message : 'неизвестная ошибка';
        console.info(
          '[twitch-stats] Статистика недоступна — показываем заглушки:',
          message,
        );
        setStats(null);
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
  }, [channel]);

  return { stats, loading, configured, error };
}
