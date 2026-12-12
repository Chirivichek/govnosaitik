import { useState } from 'react';
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  MessageSquare,
  Radio,
  Twitch,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useTwitchLive } from '../../hooks/useTwitchLive';
import { ScheduleSection } from '../schedule/ScheduleSection';
import { TwitchMediaShowcase } from './TwitchMediaShowcase';
import { TwitchStatsSection } from './TwitchStatsSection';

export function StreamPage() {
  const { channel, forceLiveTest, isLive, uptime } = useTwitchLive();
  const [showChat, setShowChat] = useState(true);

  // Twitch требует, чтобы parent совпадал с текущим доменом страницы.
  const hostname = window.location.hostname;
  const parent = encodeURIComponent(hostname);
  const playerSrc = `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${parent}&muted=false`;
  const chatSrc = `https://www.twitch.tv/embed/${encodeURIComponent(channel)}/chat?parent=${parent}&darkpopout`;
  const twitchChannelUrl = `https://www.twitch.tv/${encodeURIComponent(channel)}`;

  return (
    <>
      <section className="pt-16 pb-4">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeading eyebrow="Эфир" title="Стрим" accent="и расписание" />

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold',
                  isLive
                    ? 'live-badge border-rose-400/50 bg-rose-500/15 text-rose-200'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-2 w-2 rounded-full',
                    isLive ? 'animate-pulse bg-rose-400' : 'bg-emerald-400',
                  ].join(' ')}
                />
                {isLive ? 'В эфире' : 'Оффлайн'}
              </span>

              <span className="text-sm text-mist">
                Канал{' '}
                <a
                  href={twitchChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-neon-cyan transition-colors hover:text-white"
                >
                  @{channel}
                </a>
              </span>

              {isLive && forceLiveTest && (
                <span className="rounded-full border border-neon-violet/40 bg-neon-violet/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-neon-fuchsia uppercase">
                  тест
                </span>
              )}

              {isLive && uptime && (
                <span
                  className="max-w-full truncate text-xs text-mist/70 sm:max-w-md"
                  title={uptime}
                >
                  {uptime}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowChat((current) => !current)}
                aria-expanded={showChat}
                aria-controls="twitch-chat-panel"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-neon-violet/50 hover:text-neon-fuchsia focus-visible:ring-2 focus-visible:ring-neon-violet/60 focus-visible:outline-none"
              >
                {showChat ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showChat ? 'Скрыть чат' : 'Показать чат'}
              </button>

              <a
                href={twitchChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-neon-violet/30 bg-neon-violet/10 px-3.5 py-2 text-sm font-medium text-neon-fuchsia transition-colors hover:border-neon-violet/60 hover:bg-neon-violet/20"
              >
                Открыть на Twitch
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div
            className={[
              'grid gap-6',
              showChat
                ? 'lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)]'
                : 'grid-cols-1',
            ].join(' ')}
          >
            <GlassCard className="overflow-hidden">
              <div className="relative overflow-hidden rounded-2xl border border-neon-violet/25 bg-void-950 shadow-[0_0_50px_-20px_rgba(139,92,246,0.8)]">
                <div className="aspect-video w-full">
                  <iframe
                    src={playerSrc}
                    title={`Twitch-плеер канала ${channel}`}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-mist/70">
                <span className="inline-flex items-center gap-1.5">
                  <Twitch className="h-3.5 w-3.5 text-neon-fuchsia" />
                  Официальный плеер Twitch
                </span>
                <span>
                  parent: <code className="text-neon-cyan">{hostname}</code>
                </span>
              </div>
            </GlassCard>

            {showChat && (
              <GlassCard
                id="twitch-chat-panel"
                className="flex min-h-[480px] flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 font-bold text-white">
                    <MessageSquare className="h-5 w-5 text-neon-cyan" />
                    Чат Twitch
                  </h2>
                  <span
                    className={[
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase',
                      isLive
                        ? 'border-rose-400/40 bg-rose-500/10 text-rose-200'
                        : 'border-white/10 bg-white/[0.04] text-mist',
                    ].join(' ')}
                  >
                    <Radio className="h-3 w-3" />
                    {isLive ? 'live' : 'offline'}
                  </span>
                </div>

                <div className="mt-4 flex min-h-[420px] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-void-950">
                  <iframe
                    id="twitch-chat-embed"
                    src={chatSrc}
                    title={`Twitch-чат канала ${channel}`}
                    className="h-full w-full border-0"
                  />
                </div>
              </GlassCard>
            )}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-mist/60">
            Плеер и чат автоматически используют текущий домен в параметре{' '}
            <code className="text-neon-cyan">parent</code>. Если трансляция не
            загружается, проверьте логин канала в админке.
          </p>
        </div>
      </section>

      <TwitchStatsSection channel={channel} />

      <TwitchMediaShowcase channel={channel} />

      <ScheduleSection />
    </>
  );
}
