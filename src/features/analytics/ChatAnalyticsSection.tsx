import type { ReactNode } from 'react';
import {
  Activity,
  CaseSensitive,
  CircleHelp,
  Crown,
  MessagesSquare,
  Users,
  Zap,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type { UseChatAnalyticsResult } from '../../hooks/useChatAnalytics';
import { ChatHallOfFame } from './ChatHallOfFame';
import { ChatMoodRadar } from './ChatMoodRadar';
import { ChatPulseChart } from './ChatPulseChart';
import { ChatWordsMemes } from './ChatWordsMemes';

/**
 * Секция «Чат эфиров» на /analytics: переключатель режима, KPI, пульс
 * эфира, радар настроения, слова/мемы и зал славы.
 *
 * Презентационный компонент: весь результат `useChatAnalytics`
 * (данные, режим, выбранная сессия, статусы) приходит props-ами
 * со страницы — запросов здесь нет.
 */

const integerFormatter = new Intl.NumberFormat('ru-RU');

function formatInteger(value: number): string {
  return integerFormatter.format(Math.max(0, Math.round(value)));
}

function formatSessionDate(sessionDate: string, startedAt: string): string {
  const raw = sessionDate || startedAt.slice(0, 10);
  const timestamp = Date.parse(raw);
  if (!Number.isFinite(timestamp)) return raw || 'Эфир без даты';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

function KpiCard({
  label,
  icon,
  children,
  accentClass,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  accentClass: string;
}) {
  return (
    <GlassCard className="relative min-h-[118px] overflow-hidden !p-4">
      <span className={`pointer-events-none absolute -top-10 -right-8 h-24 w-24 rounded-full blur-3xl ${accentClass}`} />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-bold tracking-[0.16em] text-mist uppercase">{label}</p>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-neon-cyan">
            {icon}
          </span>
        </div>
        <div className="mt-auto pt-3">{children}</div>
      </div>
    </GlassCard>
  );
}

function ChartCard({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <GlassCard className="overflow-hidden !p-0">
      <div className="border-b border-white/10 px-5 py-4">
        <h3 className="flex items-center gap-2 font-bold text-white">
          {icon}
          {title}
        </h3>
        <p className="mt-1 text-xs text-mist">{subtitle}</p>
      </div>
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </GlassCard>
  );
}

function StatsPlaceholder({ title, text }: { title: string; text: string }) {
  return (
    <GlassCard className="text-center">
      <MessagesSquare className="mx-auto h-10 w-10 text-neon-violet" />
      <h3 className="mt-4 text-lg font-bold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">{text}</p>
    </GlassCard>
  );
}

function ChatSkeleton() {
  return (
    <div className="space-y-4" aria-label="Загрузка статистики чата">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="h-[118px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
      </div>
    </div>
  );
}

export function ChatAnalyticsSection(data: UseChatAnalyticsResult) {
  const {
    sessions,
    viewers,
    summary,
    selectedSession,
    selectedSessionId,
    setSelectedSessionId,
    mode,
    setMode,
    loading,
    configured,
    empty,
    error,
  } = data;

  const sessionsNote =
    summary === null
      ? ''
      : mode === 'summary'
        ? summary.sessionsCount === 1
          ? 'за 1 сохранённый эфир'
          : `за ${summary.sessionsCount} эфиров`
        : selectedSession
          ? `эфир ${formatSessionDate(selectedSession.sessionDate, selectedSession.startedAt)}`
          : '';

  return (
    <section id="analytics-chat" aria-labelledby="chat-analytics-heading" className="scroll-mt-36 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-neon-violet uppercase">
            Twitch-чат · Supabase
          </p>
          <h2 id="chat-analytics-heading" className="text-3xl font-bold text-white sm:text-4xl">
            Чат <span className="text-neon-fuchsia">эфиров</span>
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
            Сообщения, мемы, настроение и легенды чата — всё, что бот
            `twitch-chat-tracker` успел насобирать по эфирам.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1" role="group" aria-label="Режим выборки статистики чата">
            <button
              type="button"
              aria-pressed={mode === 'summary'}
              onClick={() => setMode('summary')}
              className={[
                'rounded-full px-4 py-1.5 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none',
                mode === 'summary'
                  ? 'bg-neon-violet/25 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.9)]'
                  : 'text-mist hover:text-white',
              ].join(' ')}
            >
              За все стримы
            </button>
            <button
              type="button"
              aria-pressed={mode === 'session'}
              onClick={() => setMode('session')}
              className={[
                'rounded-full px-4 py-1.5 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none',
                mode === 'session'
                  ? 'bg-neon-violet/25 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.9)]'
                  : 'text-mist hover:text-white',
              ].join(' ')}
            >
              Отдельный эфир
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-mist">
            <span className="sr-only">Дата эфира</span>
            <select
              value={selectedSessionId ?? ''}
              disabled={mode !== 'session' || sessions.length === 0}
              onChange={(event) => setSelectedSessionId(event.target.value || null)}
              className="rounded-xl border border-white/15 bg-void-900/90 px-3 py-2 text-sm font-medium text-white transition-colors hover:border-neon-violet/50 focus:border-neon-violet/60 focus-visible:ring-2 focus-visible:ring-neon-violet/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sessions.length === 0 ? (
                <option value="">Нет сохранённых эфиров</option>
              ) : (
                sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {formatSessionDate(session.sessionDate, session.startedAt)}
                    {session.totalMessages > 0
                      ? ` · ${formatInteger(session.totalMessages)} сообщ.`
                      : ''}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <ChatSkeleton />
        ) : !configured ? (
          <StatsPlaceholder
            title="Supabase не настроен"
            text={error ?? 'Статистика чата появится, когда сайт подключится к Supabase.'}
          />
        ) : empty || summary === null ? (
          <StatsPlaceholder
            title="Статистика чата пока пуста"
            text={
              error ??
                'Бот twitch-chat-tracker ещё не сохранил ни одного эфира в chat_stream_sessions. После ближайшего стрима здесь появятся пульс эфира, мемы и зал славы.'
            }
          />
        ) : (
          <>
            {error ? (
              <p className="mb-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-200/90">
                Часть данных чата недоступна: {error}. Показываем то, что удалось загрузить.
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <KpiCard
                label="Всего сообщений"
                icon={<MessagesSquare className="h-4 w-4" />}
                accentClass="bg-neon-violet/20"
              >
                <p className="font-mono text-2xl font-black text-white sm:text-3xl">
                  {formatInteger(summary.totalMessages)}
                </p>
                <p className="mt-1 text-[11px] text-mist">{sessionsNote}</p>
              </KpiCard>

              <KpiCard
                label="Уникальных чаттеров"
                icon={<Users className="h-4 w-4" />}
                accentClass="bg-neon-cyan/15"
              >
                <p className="font-mono text-2xl font-black text-white sm:text-3xl">
                  {formatInteger(summary.uniqueChatters)}
                </p>
                <p className="mt-1 text-[11px] text-mist">
                  {mode === 'summary' ? 'всего в базе зрителей' : 'в этом эфире'}
                </p>
              </KpiCard>

              <KpiCard
                label="Сообщений КАПСОМ"
                icon={<CaseSensitive className="h-4 w-4" />}
                accentClass="bg-rose-500/15"
              >
                <p className="font-mono text-2xl font-black text-white sm:text-3xl">
                  {formatInteger(summary.capsMessages)}
                </p>
                <p className="mt-1 text-[11px] text-mist">громче всех — в меру</p>
              </KpiCard>

              <KpiCard
                label="Вопросов в чат"
                icon={<CircleHelp className="h-4 w-4" />}
                accentClass="bg-neon-fuchsia/15"
              >
                <p className="font-mono text-2xl font-black text-white sm:text-3xl">
                  {formatInteger(summary.questionsCount)}
                </p>
                <p className="mt-1 text-[11px] text-mist">со знаком «?»</p>
              </KpiCard>

              <KpiCard
                label={mode === 'summary' ? 'Первонах эфиров' : 'Первонах эфира'}
                icon={<Crown className="h-4 w-4" />}
                accentClass="bg-amber-300/15"
              >
                <p className="truncate text-xl font-black text-white sm:text-2xl">
                  {summary.firstChatterUsername ?? '—'}
                </p>
                <p className="mt-1 text-[11px] text-mist">
                  {summary.firstChatterUsername
                    ? mode === 'summary'
                      ? 'первый в последнем эфире'
                      : 'первый написал в этом эфире'
                    : 'пока никто не успел первым'}
                </p>
              </KpiCard>
            </div>

            <div className="mt-4">
              <ChartCard
                title="Пульс эфира"
                subtitle="Активность чата по пятиминуткам: сообщения и уникальные чаттеры. Наведи на точку — увидишь слово или мем момента."
                icon={<Activity className="h-5 w-5 text-neon-cyan" />}
              >
                <ChatPulseChart buckets={summary.timelineBuckets} />
              </ChartCard>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <ChartCard
                title="Радар настроения"
                subtitle="Смех, хайп, вопросы, милота и пасты — в процентах от самой яркой оси."
                icon={<Zap className="h-5 w-5 text-neon-fuchsia" />}
              >
                <ChatMoodRadar mood={summary.moodStats} />
              </ChartCard>

              <ChartCard
                title="Слова и мемы"
                subtitle="Самое частотное в чате: топ слов и фирменный счётчик мемов."
                icon={<MessagesSquare className="h-5 w-5 text-neon-violet" />}
              >
                <ChatWordsMemes topWords={summary.topWords} memeCounts={summary.memeCounts} />
              </ChartCard>
            </div>

            <div className="mt-4">
              <ChartCard
                title="Зал славы зрителей"
                subtitle="Топ самых активных чаттеров по сообщениям — независимо от выбранного режима эфира."
                icon={<Crown className="h-5 w-5 text-amber-300" />}
              >
                <ChatHallOfFame viewers={viewers} />
              </ChartCard>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
