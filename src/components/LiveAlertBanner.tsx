import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Radio, X } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { useTwitchLive } from '../hooks/useTwitchLive';

const DISMISSED_STORAGE_KEY = 'wolfgardsite:live-banner-dismissed';

function wasBannerDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Неоновый баннер под навбаром, пока канал находится в прямом эфире. */
export function LiveAlertBanner() {
  const { config } = useSiteContent();
  const { channel, isLive } = useTwitchLive();
  const [dismissed, setDismissed] = useState(wasBannerDismissed);

  if (!isLive || dismissed) return null;

  const announcement =
    config.twitch?.liveAnnouncement?.trim() || 'Эфир уже идёт! Залетаем на стрим!';

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, '1');
    } catch {
      // Приватный режим или заблокированное хранилище — просто скрываем баннер.
    }
  };

  return (
    <div className="relative z-30 mx-auto max-w-6xl px-4 pt-4">
      <div
        role="status"
        className="live-banner-border relative overflow-hidden rounded-2xl p-[1.5px] shadow-[0_0_48px_-18px_rgba(244,63,94,0.9)]"
      >
        <div className="relative flex flex-col gap-4 rounded-[calc(1rem-1px)] bg-void-900/95 px-4 py-3.5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="pointer-events-none absolute -top-16 -right-8 h-40 w-40 rounded-full bg-neon-fuchsia/15 blur-3xl" />

          <div className="relative flex items-center gap-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/15 text-rose-200 shadow-[0_0_26px_-8px_rgba(244,63,94,0.95)]">
              <Radio className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-void-900 bg-rose-500" />
              </span>
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.28em] text-rose-300 uppercase">
                LIVE · @{channel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white sm:text-base">
                {announcement}
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-2 self-stretch sm:self-auto">
            <Link
              to="/stream"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_28px_-8px_rgba(244,63,94,0.95)] transition-transform hover:scale-[1.02] hover:bg-rose-400 sm:flex-none"
            >
              Смотреть прямо здесь
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Скрыть LIVE-оповещение"
              title="Скрыть до конца сессии"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-mist transition-colors hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-white focus-visible:ring-2 focus-visible:ring-rose-400/70 focus-visible:outline-none"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
