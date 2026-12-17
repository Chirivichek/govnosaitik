import { lazy, Suspense, useMemo, type ReactNode } from 'react';
import { Activity, Eye, Radio, Users, Youtube } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import { useChatAnalytics } from '../../hooks/useChatAnalytics';
import { useTwitchLive } from '../../hooks/useTwitchLive';
import { useTwitchStats } from '../../hooks/useTwitchStats';
import {
  useYouTubeStats,
  youtubeChannelRequestsFromSettings,
} from '../../hooks/useYouTubeStats';
import { AnalyticsStickyNav, type AnalyticsNavItem } from './AnalyticsStickyNav';
import { TwitchStatsView } from './TwitchStatsSection';
import { YouTubeStatsSection } from './YouTubeStatsSection';

/**
 * Страница «Аналитика»: вся живая статистика платформы в одном месте —
 * «Пульс канала» Twitch, статистика Twitch-чата из Supabase (бот
 * `twitch-chat-tracker`), оба YouTube-канала (каверы и Shorts) и общая
 * сводка охвата сверху. Данные тянут только хуки (`useTwitchStats`,
 * `useChatAnalytics`, `useYouTubeStats`), секции — презентационные:
 * вёрстку можно менять, не трогая запросы и бэкенд-роуты
 * (/api/twitch-stats, /api/youtube-stats).
 */

// Секция чата тянет recharts — грузим её отдельным чанком, чтобы главный
// бандл публичных страниц не распухал (как админка в App.tsx).
const ChatAnalyticsSection = lazy(() =>
  import('./ChatAnalyticsSection').then((module) => ({ default: module.ChatAnalyticsSection })),
);

const integerFormatter = new Intl.NumberFormat('ru-RU');

function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return integerFormatter.format(Math.max(0, Math.round(value)));
}

function SummaryCard({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <GlassCard className="relative overflow-hidden !p-5">
      <span className="pointer-events-none absolute -top-10 -right-8 h-28 w-28 rounded-full bg-neon-violet/20 blur-3xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-bold tracking-[0.2em] text-mist uppercase">{label}</p>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-neon-cyan">
            {icon}
          </span>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </GlassCard>
  );
}

export function AnalyticsPage() {
  const config = useSiteContent().config;
  const { channel, isLive } = useTwitchLive();

  // Единственный источник twitch-статистики на странице: результат хука
  // уходит и в сводку охвата, и в презентационную TwitchStatsView.
  const twitchStats = useTwitchStats(channel);

  // Статистика чата из Supabase-таблиц бота twitch-chat-tracker.
  const chatAnalytics = useChatAnalytics(channel);

  const youtubeRequests = useMemo(
    () => youtubeChannelRequestsFromSettings(config.youtube),
    [config.youtube],
  );
  const youtubeStats = useYouTubeStats(youtubeRequests);
  const hasYoutubeAnalytics = youtubeRequests.length > 0;

  const navItems = useMemo<AnalyticsNavItem[]>(() => {
    const items: AnalyticsNavItem[] = [
      { id: 'analytics-overview', label: 'Общее' },
      { id: 'analytics-twitch', label: 'Twitch' },
      { id: 'analytics-chat', label: 'Чат' },
    ];
    if (hasYoutubeAnalytics) {
      items.push({ id: 'analytics-youtube', label: 'YouTube' });
    }
    return items;
  }, [hasYoutubeAnalytics]);

  const twitchFollowers = twitchStats.stats?.followersTotal ?? null;
  const youtubeSubscribers = youtubeStats.totals?.subscriberCount ?? null;
  const totalAudience =
    twitchFollowers !== null && youtubeSubscribers !== null
      ? twitchFollowers + youtubeSubscribers
      : (twitchFollowers ?? youtubeSubscribers);
  const totalAudienceNote =
    twitchFollowers !== null && youtubeSubscribers !== null
      ? 'Twitch-фолловеры + подписчики YouTube'
      : twitchFollowers !== null
        ? 'Только Twitch — по YouTube данных пока нет'
        : youtubeSubscribers !== null
          ? 'Только YouTube — по Twitch данных пока нет'
          : 'Появится, когда Twitch или YouTube API вернут данные';

  return (
    <section className="pt-16 pb-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Цифры и охваты" title="Аналитика" accent="платформ" />

        <AnalyticsStickyNav items={navItems} />

        {/* Общая сводка охвата по всем платформам */}
        <div id="analytics-overview" className="scroll-mt-36 pt-10">
          <h2 className="text-xl font-bold text-white">
            Общее <span className="text-neon-fuchsia">охват</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
            Краткая сводка по всем каналам сразу: аудитория Twitch и YouTube,
            просмотры и активность. Детали по каждой платформе — ниже.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryCard label="Аудитория · все платформы" icon={<Users className="h-5 w-5" />}>
              <p className="font-mono text-3xl font-black text-white">
                {twitchStats.loading ? '…' : formatInteger(totalAudience)}
              </p>
              <p className="mt-1 text-xs text-mist">{totalAudienceNote}</p>
            </SummaryCard>

            <SummaryCard label="Twitch · эфиры за 30 дней" icon={<Radio className="h-5 w-5" />}>
              <p className="font-mono text-3xl font-black text-white">
                {twitchStats.loading
                  ? '…'
                  : formatInteger(twitchStats.stats?.streamsLast30Days)}
              </p>
              <p className="mt-1 text-xs text-mist">
                {isLive
                  ? 'Прямо сейчас идёт эфир — загляни на «Стрим»'
                  : `Канал @${channel}: эфиры и часы — в «Пульсе канала» ниже`}
              </p>
            </SummaryCard>

            <SummaryCard label="YouTube · просмотры" icon={<Eye className="h-5 w-5" />}>
              <p className="font-mono text-3xl font-black text-white">
                {youtubeStats.loading
                  ? '…'
                  : hasYoutubeAnalytics
                    ? formatInteger(youtubeStats.totals?.totalViewCount)
                    : '—'}
              </p>
              <p className="mt-1 text-xs text-mist">
                {hasYoutubeAnalytics
                  ? `по ${youtubeStats.totals?.channelsCount ?? 0} каналам суммарно`
                  : 'Каналы YouTube не настроены в админке'}
              </p>
            </SummaryCard>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-mist/70">
            <Activity className="h-3.5 w-3.5 shrink-0 text-neon-cyan" />
            Живые цифры Twitch и YouTube в одном неоновом пульсе — без лишнего шума на
            страницах стрима и соцсетей.
          </p>
        </div>
      </div>

      {/* Twitch: секция сама рендерит собственный контейнер */}
      <TwitchStatsView
        id="analytics-twitch"
        stats={twitchStats.stats}
        loading={twitchStats.loading}
        configured={twitchStats.configured}
        error={twitchStats.error}
      />

      <div className="mx-auto max-w-6xl px-4">
        <Suspense
          fallback={
            <section id="analytics-chat" className="scroll-mt-36 pt-16" aria-label="Загрузка статистики чата">
              <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
            </section>
          }
        >
          <ChatAnalyticsSection {...chatAnalytics} />
        </Suspense>
      </div>

      {hasYoutubeAnalytics ? (
        <div className="mx-auto max-w-6xl px-4">
          <YouTubeStatsSection
            id="analytics-youtube"
            data={youtubeStats.data}
            loading={youtubeStats.loading}
            configured={youtubeStats.configured}
            error={youtubeStats.error}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 pt-14">
          <GlassCard className="text-center">
            <Youtube className="mx-auto h-10 w-10 text-rose-300" />
            <h3 className="mt-4 text-lg font-bold text-white">YouTube пока не настроен</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
              Укажите оба YouTube-канала (основной и канал Shorts) в админке — здесь
              появятся просмотры, подписчики и свежие ролики.
            </p>
          </GlassCard>
        </div>
      )}
    </section>
  );
}
