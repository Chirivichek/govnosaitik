import { useEffect, useMemo, useState } from 'react';
import type { ManualClip, ManualVod } from '../data/vtuberConfig';
import {
  buildTwitchMediaShowcase,
  type ClipPeriod,
  type RemoteTwitchMedia,
  type TwitchMediaShowcaseData,
} from '../lib/twitchMedia';

interface UseTwitchMediaOptions {
  channel: string;
  period: ClipPeriod;
  manualClips?: ManualClip[];
  manualVods?: ManualVod[];
}

export interface UseTwitchMediaResult extends TwitchMediaShowcaseData {
  loading: boolean;
  /** Ошибка запроса к `/api/twitch-media`; в UI не блокирует ручную витрину. */
  error: string | null;
}

function parsePayload(value: unknown): RemoteTwitchMedia {
  if (!value || typeof value !== 'object') {
    throw new Error('API вернул пустой ответ');
  }

  const payload = value as RemoteTwitchMedia;
  if (typeof payload.configured !== 'boolean') {
    throw new Error('API вернул ответ без поля configured');
  }

  return payload;
}

/**
 * Загружает автоматическую витрину Twitch и сразу подмешивает ручные записи.
 * При отсутствии ключей, 404, HTML вместо JSON или сетевой ошибке возвращает
 * рабочую ручную подборку из `VTuberConfig`.
 */
export function useTwitchMedia({
  channel,
  period,
  manualClips = [],
  manualVods = [],
}: UseTwitchMediaOptions): UseTwitchMediaResult {
  const [remote, setRemote] = useState<RemoteTwitchMedia | null>(null);
  const [loading, setLoading] = useState(Boolean(channel));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!channel) {
      setRemote(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    // Не показываем данные предыдущего периода, пока грузится новый.
    setRemote(null);
    setError(null);
    setLoading(true);

    const params = new URLSearchParams({ channel, period });

    void fetch(`/api/twitch-media?${params.toString()}`, {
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

        return parsePayload(await response.json());
      })
      .then((payload) => {
        if (!active) return;
        setRemote(payload);
        setError(payload.source === 'fallback' ? payload.error ?? null : null);
      })
      .catch((fetchError: unknown) => {
        if (!active || (fetchError as { name?: string }).name === 'AbortError') return;

        const message =
          fetchError instanceof Error ? fetchError.message : 'неизвестная ошибка';
        console.info(
          '[twitch-media] API недоступен — показываем ручную витрину:',
          message,
        );
        setError(message);
        setRemote({ configured: false, source: 'fallback', error: message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [channel, period]);

  const showcase = useMemo(
    () =>
      buildTwitchMediaShowcase({
        remote,
        period,
        manualClips,
        manualVods,
      }),
    [manualClips, manualVods, period, remote],
  );

  return {
    ...showcase,
    loading,
    error,
  };
}
