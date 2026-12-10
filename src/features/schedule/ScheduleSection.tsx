import { CalendarDays } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { weekDays } from '../../data/vtuberConfig';
import { useSiteContent } from '../../context/SiteContentContext';

export function ScheduleSection() {
  const { schedule } = useSiteContent().config;
  const todayIndex = (new Date().getDay() + 6) % 7; // 0 = Понедельник

  return (
    <section id="schedule" className="scroll-mt-28 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Таймминг" title="Расписание" accent="стримов" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {weekDays.map((day) => {
            const entry = schedule.find((s) => s.day === day);
            const isToday = day === weekDays[todayIndex];
            const isOffline = entry?.status === 'offline';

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

                {entry && !isOffline ? (
                  <>
                    <p className="text-3xl font-extrabold text-neon-fuchsia">{entry.time}</p>
                    <p className="font-semibold text-ink">{entry.title}</p>
                    <p className="text-sm text-mist">{entry.game}</p>
                  </>
                ) : (
                  <p className="text-sm text-mist">Серия выходных и перерывов.</p>
                )}

                {entry?.status === 'planned' && (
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
