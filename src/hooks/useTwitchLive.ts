import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSiteContent } from '../context/SiteContentContext';

const CHECK_INTERVAL_MS = 60_000;
const DEFAULT_TWITCH_CHANNEL = 'monstercat';

interface TwitchLiveContextValue {
  /** Канал, для которого проверяется статус. */
  channel: string;
  /** Включён ли принудительный тестовый режим из админки. */
  forceLiveTest: boolean;
  /** Идёт ли прямой эфир в данный момент. */
  isLive: boolean;
  /** Текст аптайма от decapi.me, если канал в эфире. */
  uptime: string | null;
}

const TwitchLiveContext = createContext<TwitchLiveContextValue | undefined>(undefined);

/**
 * Один общий статус Twitch для всего сайта: навбар, баннер, hero и плеер
 * не делают отдельные запросы, а читают состояние из этого провайдера.
 */
export function TwitchLiveProvider({ children }: { children: ReactNode }) {
  const { config } = useSiteContent();
  const channel = config.twitch?.channel?.trim() || DEFAULT_TWITCH_CHANNEL;
  const forceLiveTest = config.twitch?.forceLiveTest === true;
  const [remoteStatus, setRemoteStatus] = useState<{
    isLive: boolean;
    uptime: string | null;
  }>({ isLive: false, uptime: null });

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | undefined;

    // Пока идёт новая проверка (или включён тест), старый статус не должен
    // оставлять сайт в состоянии LIVE.
    setRemoteStatus({ isLive: false, uptime: null });

    if (forceLiveTest || !channel) return;

    const checkStatus = async () => {
      controller?.abort();
      controller = new AbortController();

      try {
        const response = await fetch(
          `https://decapi.me/twitch/uptime/${encodeURIComponent(channel)}`,
          {
            cache: 'no-store',
            headers: { Accept: 'text/plain' },
            signal: controller.signal,
          },
        );
        const text = (await response.text()).trim();

        if (cancelled) return;

        const normalized = text.toLowerCase();
        const isOffline =
          !response.ok || normalized.includes('offline') || normalized.includes('error');

        setRemoteStatus({
          isLive: !isOffline,
          uptime: isOffline ? null : text || null,
        });
      } catch (error) {
        if (cancelled || (error as { name?: string }).name === 'AbortError') return;
        setRemoteStatus({ isLive: false, uptime: null });
      }
    };

    void checkStatus();
    const intervalId = window.setInterval(() => {
      void checkStatus();
    }, CHECK_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller?.abort();
      window.clearInterval(intervalId);
    };
  }, [channel, forceLiveTest]);

  const isLive = forceLiveTest || remoteStatus.isLive;

  const value = useMemo<TwitchLiveContextValue>(
    () => ({
      channel,
      forceLiveTest,
      isLive,
      uptime: forceLiveTest ? null : remoteStatus.uptime,
    }),
    [channel, forceLiveTest, isLive, remoteStatus.uptime],
  );

  return createElement(TwitchLiveContext.Provider, { value }, children);
}

export function useTwitchLive(): TwitchLiveContextValue {
  const context = useContext(TwitchLiveContext);
  if (!context) {
    throw new Error('useTwitchLive должен использоваться внутри TwitchLiveProvider');
  }
  return context;
}
