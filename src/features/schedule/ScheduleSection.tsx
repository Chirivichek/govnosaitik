import { useEffect, useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { weekDays, type StreamEntry } from '../../data/vtuberConfig';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  SCHEDULE_TIMEZONE_KEYS,
  SCHEDULE_TIMEZONES,
  STREAMER_TIMEZONE,
  convertScheduleEntry,
  formatOriginalSlotHint,
  parseScheduleTime,
  todayIndexInTimezone,
  type ConvertedScheduleSlot,
  type ScheduleTimezoneKey,
} from '../../lib/scheduleTime';

/**
 * Расписание стримов. В конфиге время хранится в часовом поясе стримера,
 * который в UI подписан MT (по IANA — `America/Regina`, фиксированные
 * UTC−6 круглый год без DST) — зритель переключает отображение между
 * MT / Киев (`Europe/Kyiv`) / МСК (`Europe/Moscow`), выбор запоминается
 * в `localStorage`. Слоты при конвертации автоматически переезжают
 * в карточку того дня недели, на который приходятся в выбранном поясе
 * (вт 19:00 MT → ср по Киеву), с подписью исходного времени. DST целевых
 * поясов учитывается через `Intl` (см. `lib/scheduleTime.ts`).
 */

const STORAGE_KEY = 'schedule-timezone';

function readInitialTimezone(): ScheduleTimezoneKey {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'mt' || stored === 'kyiv' || stored === 'msk') return stored;
  } catch {
    // localStorage может быть недоступен (приватный режим) — молча MT.
  }
  return 'mt';
}

interface DisplayEntry {
  entry: StreamEntry;
  converted: ConvertedScheduleSlot;
}

export function ScheduleSection() {
  const { schedule } = useSiteContent().config;
  const [timezone, setTimezone] = useState<ScheduleTimezoneKey>(readInitialTimezone);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, timezone);
    } catch {
      // Не страшно: выбор просто не запомнится.
    }
  }, [timezone]);

  const { plannedByDay, todayName } = useMemo(() => {
    const byDay = new Map<string, DisplayEntry[]>();

    for (const entry of schedule) {
      if (entry.status !== 'planned') continue;
      // Невалидное время (например «—») не конвертируем и не двигаем.
      if (!parseScheduleTime(entry.time)) continue;

      const converted = convertScheduleEntry(entry, timezone);
      const display: DisplayEntry = { entry, converted };
      const list = byDay.get(converted.day) ?? [];
      list.push(display);
      byDay.set(converted.day, list);
    }

    return {
      plannedByDay: byDay,
      todayName: weekDays[todayIndexInTimezone(timezone)],
    };
  }, [schedule, timezone]);

  const activeTimezone = SCHEDULE_TIMEZONES[timezone];

  return (
    <section id="schedule" className="scroll-mt-28 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Таймминг" title="Расписание" accent="стримов" />

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-sm leading-relaxed text-mist">
            {timezone === 'mt' ? (
              <>
                Время указано в часовом поясе стримера — MT
                (без перевода часов, UTC−6,{' '}
                <code className="text-neon-cyan">{STREAMER_TIMEZONE}</code>).
              </>
            ) : (
              <>
                Пересчитано из MT (без перевода часов, UTC−6,{' '}
                <code className="text-neon-cyan">{STREAMER_TIMEZONE}</code>) в «
                {activeTimezone.label}». День недели подставлен автоматически —
                вечерний эфир по MT может оказаться уже следующим днём у тебя.
              </>
            )}
          </p>

          <div
            className="inline-flex shrink-0 rounded-full border border-white/10 bg-white/[0.04] p-1"
            role="group"
            aria-label="Часовой пояс расписания"
          >
            {SCHEDULE_TIMEZONE_KEYS.map((key) => {
              const info = SCHEDULE_TIMEZONES[key];
              const isActive = key === timezone;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isActive}
                  title={info.label}
                  onClick={() => setTimezone(key)}
                  className={[
                    'rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none',
                    isActive
                      ? 'bg-neon-violet/25 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.9)]'
                      : 'text-mist hover:text-white',
                  ].join(' ')}
                >
                  {info.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {weekDays.map((day) => {
            const entries = plannedByDay.get(day) ?? [];
            const originalEntry = schedule.find((s) => s.day === day);
            const isToday = day === todayName;
            const isOffline = entries.length === 0;

            const cardClasses = [
              'relative flex flex-col gap-3 rounded-2xl border p-5 backdrop-blur transition-all duration-300',
              isToday
                ? 'border-neon-cyan/60 bg-neon-violet/10 shadow-[0_0_36px_-12px_rgba(34,211,238,0.6)]'
                : 'border-white/10 bg-white/[0.03] hover:border-neon-violet/50',
              isOffline ? 'opacity-65' : '',
            ].join(' ');

            return (
              <GlassCard key={day} className={cardClasses}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-white">{day}</h3>
                  {isToday ? (
                    <span className="rounded-full border border-neon-cyan/50 bg-neon-cyan/10 px-2.5 py-0.5 text-xs font-semibold text-neon-cyan">
                      Сегодня
                    </span>
                  ) : (
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-mist">
                      {isOffline ? 'Офлайн' : 'Стрим'}
                    </span>
                  )}
                </div>

                {entries.length > 0 ? (
                  entries.map((display) => (
                    <div key={`${display.entry.day}-${display.entry.time}-${display.entry.title}`} className="flex flex-col gap-1">
                      <p className="text-3xl font-extrabold text-neon-fuchsia">
                        {display.converted.time}
                      </p>
                      <p className="font-semibold text-ink">{display.entry.title}</p>
                      <p className="text-sm text-mist">{display.entry.game}</p>
                      {display.converted.dayShift !== 0 ? (
                        <p className="text-[11px] font-medium text-neon-cyan/80">
                          {formatOriginalSlotHint(display.converted)}
                        </p>
                      ) : null}
                    </div>
                  ))
                ) : originalEntry && originalEntry.status !== 'offline' ? (
                  <>
                    <p className="text-3xl font-extrabold text-neon-fuchsia">{originalEntry.time}</p>
                    <p className="font-semibold text-ink">{originalEntry.title}</p>
                    <p className="text-sm text-mist">{originalEntry.game}</p>
                  </>
                ) : (
                  <p className="text-sm text-mist">Серия выходных и перерывов.</p>
                )}

                {entries.length > 0 && (
                  <span className="mt-auto inline-flex w-fit rounded-full border border-neon-violet/50 bg-neon-violet/15 px-3 py-1 text-xs font-semibold text-neon-fuchsia">
                    Запланировано
                  </span>
                )}
              </GlassCard>
            );
          })}
        </div>

        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-mist">
          <CalendarDays className="h-4 w-4 text-neon-violet" />
          Точное время и эфир могут меняться — следите за тикетами в Discord.
        </p>
      </div>
    </section>
  );
}
