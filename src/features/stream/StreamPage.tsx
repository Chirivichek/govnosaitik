import { ArrowUpRight, MessageSquare, Twitch } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import { ScheduleSection } from '../schedule/ScheduleSection';

const chatPlaceholders = ['w-3/4', 'w-2/3', 'w-4/5', 'w-1/2'];

export function StreamPage() {
  const { socials } = useSiteContent().config;
  const twitch = socials.find((social) => social.id === 'twitch');

  return (
    <>
      <section className="pt-16 pb-4">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeading eyebrow="Эфир" title="Стрим" accent="и расписание" />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <GlassCard className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Трансляция сейчас оффлайн
                </span>
                <span className="text-xs tracking-wider text-mist uppercase">
                  Плеер и чат Twitch
                </span>
              </div>

              {/* TODO(Этап 2): встроить Twitch Player iframe и Twitch Chat. */}
              <div className="relative mt-5 aspect-video overflow-hidden rounded-2xl border border-neon-violet/25 bg-gradient-to-br from-void-800 via-void-900 to-void-950">
                <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-neon-violet/20 blur-[90px]" />
                <div className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-neon-cyan/15 blur-[90px]" />

                <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-neon-violet/30 bg-neon-violet/15 text-neon-fuchsia shadow-[0_0_40px_-12px_rgba(139,92,246,0.8)]">
                    <Twitch className="h-8 w-8" />
                  </span>
                  <h2 className="mt-5 text-xl font-bold text-white sm:text-2xl">
                    Скоро здесь появится плеер Twitch
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-mist">
                    Когда начнётся эфир, это место займёт прямой плеер. Пока можно
                    посмотреть расписание ниже или открыть канал на Twitch.
                  </p>

                  {twitch && (
                    <a
                      href={twitch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neon-violet px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_32px_-8px_rgba(139,92,246,0.8)] transition-transform hover:scale-105"
                    >
                      Открыть Twitch
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-mist/70">
                Статус «оффлайн» пока статичен. На Этапе 2 сюда будет подключён реальный
                статус стрима и встроенный плеер Twitch.
              </p>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-bold text-white">
                  <MessageSquare className="h-5 w-5 text-neon-cyan" />
                  Чат Twitch
                </h2>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-mist">
                  скоро
                </span>
              </div>

              <div className="mt-5 flex flex-1 flex-col gap-3 rounded-2xl border border-white/5 bg-void-950/40 p-4">
                {chatPlaceholders.map((width) => (
                  <div
                    key={width}
                    className="space-y-2 rounded-xl border border-white/5 bg-white/[0.03] p-3"
                  >
                    <div className={`h-2.5 ${width} rounded-full bg-white/10`} />
                    <div className="h-2 w-1/2 rounded-full bg-white/5" />
                  </div>
                ))}

                <div className="mt-auto rounded-xl border border-neon-violet/20 bg-neon-violet/5 p-3 text-center text-xs leading-relaxed text-mist">
                  Чат подключим вместе с плеером на Этапе 2.
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      <ScheduleSection />
    </>
  );
}
