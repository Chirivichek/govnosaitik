import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Radio } from 'lucide-react';
import type { StreamEntry } from '../data/vtuberConfig';
import { useSiteContent } from '../context/SiteContentContext';
import { useTwitchLive } from '../hooks/useTwitchLive';
import {
  formatCountdown,
  getNextScheduledStream,
  type ScheduledStream,
} from '../lib/nextStream';
import {
  STREAMER_TIMEZONE,
  weekdayShortLabel,
  zonedCalendarDayNumber,
} from '../lib/scheduleTime';

/**
 * Живой обратный отсчёт до следующего стрима: тикающий таймер (1 секунда),
 * ближайший `planned`-слот из `lib/nextStream` (время в Mountain Standard
 * Time стримера, `America/Phoenix`, UTC−7 без DST) и LIVE-статус из `useTwitchLive`.
 *
 * Используется и компактной плашкой на главной (`HeroSection`), и карточкой
 * «Пульс канала» на `/analytics` (`TwitchStatsSection`) — логика тиканья
 * живёт только здесь.
 */
export interface NextStreamCountdownData {
  now: Date;
  isLive: boolean;
  uptime: string | null;
  nextStream: ScheduledStream | null;
  /** Оставшееся время как `ЧЧ:ММ:СС` (или null в LIVE/без слота). */
  countdown: string | null;
}

/**
 * Тикающий хук обратного отсчёта. `isLive`/`uptime` можно переопределить
 * пропсами сверху (например, карточка в «Пульсе» получает их от своей
 * секции), по умолчанию берутся из общего `useTwitchLive`.
 */
export function useNextStreamCountdown(
  schedule: StreamEntry[],
  isLiveOverride?: boolean,
  uptimeOverride?: string | null,
): NextStreamCountdownData {
  const live = useTwitchLive();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const isLive = isLiveOverride ?? live.isLive;
  const uptime = uptimeOverride ?? live.uptime;

  const nextStream = useMemo(
    () => getNextScheduledStream(schedule, now),
    [now, schedule],
  );

  return {
    now,
    isLive,
    uptime,
    nextStream,
    countdown: nextStream ? formatCountdown(nextStream.startsAt, now) : null,
  };
}

/** Компактная подпись старта в MT: «Сегодня · 20:00 МТ», «вт · 20:00 МТ». */
function formatStartLabel(nextStream: ScheduledStream, now: Date): string {
  const dayDiff =
    zonedCalendarDayNumber(nextStream.startsAt, STREAMER_TIMEZONE) -
    zonedCalendarDayNumber(now, STREAMER_TIMEZONE);
  const time = nextStream.entry.time;

  if (dayDiff === 0) return `Сегодня · ${time} МТ`;
  if (dayDiff === 1) return `Завтра · ${time} МТ`;
  return `${weekdayShortLabel(nextStream.entry.day)} · ${time} МТ`;
}

export interface NextStreamCountdownProps {
  /** Расписание; по умолчанию — из конфига сайта. */
  schedule?: StreamEntry[];
  isLive?: boolean;
  uptime?: string | null;
  className?: string;
}

/**
 * Компактная неоновая плашка обратного отсчёта для первого экрана:
 * OFFLINE — таймер до ближайшего эфира, LIVE — пульсирующая плашка
 * «В эфире прямо сейчас!» с аптаймом. Клик в обоих случаях ведёт
 * на `/stream`. Без ближайшего слота — аккуратная заглушка
 * «Расписание уточняется».
 */
export function NextStreamCountdown({
  schedule: scheduleProp,
  isLive: isLiveProp,
  uptime: uptimeProp,
  className = '',
}: NextStreamCountdownProps) {
  const { schedule: configSchedule } = useSiteContent().config;
  const schedule = scheduleProp ?? configSchedule;
  const { now, isLive, uptime, nextStream, countdown } = useNextStreamCountdown(
    schedule,
    isLiveProp,
    uptimeProp,
  );

  if (isLive) {
    return (
      <Link
        to="/stream"
        aria-label={uptime ? `В эфире прямо сейчас! Уже в эфире: ${uptime}` : 'В эфире прямо сейчас!'}
        className={`live-badge group inline-flex w-full items-center gap-3 rounded-2xl border border-rose-400/50 bg-rose-500/10 px-4 py-3 backdrop-blur-xl transition-all hover:border-rose-300/70 hover:bg-rose-500/15 focus-visible:ring-2 focus-visible:ring-rose-400/70 focus-visible:outline-none ${className}`}
      >
        <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-bold text-rose-200">
            <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
            В эфире прямо сейчас!
          </span>
          <span className="mt-0.5 block truncate text-xs text-rose-100/70">
            {uptime ? `Уже в эфире: ${uptime} — залетай на стрим` : 'Залетай на стрим — сейчас самое интересное'}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-rose-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    );
  }

  if (!nextStream || !countdown) {
    return (
      <Link
        to="/stream"
        className={`group inline-flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-xl transition-all hover:border-neon-violet/50 hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none ${className}`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-mist">
          <CalendarClock className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-white">Следующий стрим</span>
          <span className="mt-0.5 block truncate text-xs text-mist">Расписание уточняется</span>
        </span>
      </Link>
    );
  }

  const title = nextStream.entry.title?.trim();
  const game = nextStream.entry.game?.trim();
  const subtitle = title && title !== '—' ? title : game && game !== '—' ? game : null;

  return (
    <Link
      to="/stream"
      aria-label={`Следующий стрим: ${formatStartLabel(nextStream, now)}${subtitle ? `, ${subtitle}` : ''}`}
      className={`group inline-flex w-full items-center gap-3 rounded-2xl border border-neon-violet/35 bg-white/[0.04] px-4 py-3 shadow-[0_0_36px_-14px_rgba(139,92,246,0.8)] backdrop-blur-xl transition-all hover:border-neon-violet/60 hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none ${className}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neon-violet/35 bg-neon-violet/10 text-neon-fuchsia">
        <CalendarClock className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-bold tracking-[0.18em] text-mist uppercase">
          Следующий стрим
        </span>
        <span className="mt-0.5 block truncate text-xs font-medium text-neon-cyan">
          {formatStartLabel(nextStream, now)}
          {subtitle ? <span className="text-mist"> · {subtitle}</span> : null}
        </span>
      </span>
      <span
        role="timer"
        aria-label={`До эфира ${countdown}`}
        className="shrink-0 font-mono text-xl font-black tracking-tight text-white tabular-nums sm:text-2xl"
      >
        {countdown}
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-neon-fuchsia transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
