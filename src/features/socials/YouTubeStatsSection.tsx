import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Clock3,
  Eye,
  Heart,
  Loader2,
  Play,
  Scissors,
  Users,
  Video,
  Youtube,
  Zap,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type {
  YoutubeChannelKind,
  YoutubeChannelStats,
  YoutubeStatsData,
  YoutubeTotals,
  YoutubeVideo,
} from '../../hooks/useYouTubeStats';

/**
 * Презентационный слой YouTube-аналитики.
 *
 * Компонент ничего не запрашивает сам: данные приходят из
 * `useYouTubeStats` (хук живёт на странице). Здесь только вёрстка —
 * её можно полностью заменить другим визуалом, передавая те же props:
 * `data` (каналы + totals), `loading`, `configured`, `error`.
 *
 * Ролики делятся по серверному флагу `isShort` (длительность <= 60 c):
 * обычные видео/каверы рендерятся широкой витриной 16:9, Shorts —
 * вертикальной сеткой 9:16 с графиком просмотров/вовлечённости.
 */

export interface YouTubeStatsSectionProps {
  data: YoutubeStatsData | null;
  loading: boolean;
  configured: boolean;
  error: string | null;
  /** Якорь секции для sticky-навигатора на /socials. */
  id?: string;
}

const integerFormatter = new Intl.NumberFormat('ru-RU');
const compactFormatter = new Intl.NumberFormat('ru-RU', {
  notation: 'compact',
  maximumFractionDigits: 1,
});
const percentFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatInteger(value: number): string {
  return integerFormatter.format(Math.max(0, Math.round(value)));
}

function formatCompact(value: number): string {
  return compactFormatter.format(Math.max(0, value));
}

function formatPercent(value: number): string {
  return `${percentFormatter.format(Math.max(0, value))}%`;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(hours > 0 ? 2 : 1, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatDate(iso: string): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

function engagementOf(video: YoutubeVideo): number {
  if (video.viewCount <= 0) return 0;
  return ((video.likeCount + video.commentCount) / video.viewCount) * 100;
}

/** Какая вкладка соответствует каналу: явная роль или большинство роликов. */
function effectiveKind(channel: YoutubeChannelStats): YoutubeChannelKind {
  if (channel.kind !== 'generic') return channel.kind;
  if (channel.videos.length === 0) return 'generic';
  return channel.shortsCount > channel.longVideosCount ? 'shorts' : 'main';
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
    <GlassCard className="relative min-h-[132px] overflow-hidden !p-5">
      <span className={`pointer-events-none absolute -top-10 -right-8 h-28 w-28 rounded-full blur-3xl ${accentClass}`} />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-bold tracking-[0.2em] text-mist uppercase">{label}</p>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-neon-cyan">
            {icon}
          </span>
        </div>
        <div className="mt-3 flex flex-1 flex-col justify-end">{children}</div>
      </div>
    </GlassCard>
  );
}

function MetricChip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-void-950/60 px-2.5 py-1 text-[11px] font-medium text-mist">
      {icon}
      {children}
    </span>
  );
}

function LongVideoCard({ video }: { video: YoutubeVideo }) {
  const date = formatDate(video.publishedAt);
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-all duration-300 hover:border-neon-violet/60 hover:shadow-[0_0_36px_-12px_rgba(139,92,246,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet/70"
    >
      <div className="relative aspect-video overflow-hidden bg-void-800">
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-mist/50">
            <Play className="h-10 w-10" />
          </span>
        )}
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md bg-void-950/85 px-2 py-0.5 font-mono text-xs font-semibold text-white">
          <Clock3 className="h-3 w-3" />
          {formatDuration(video.durationSeconds)}
        </span>
        <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-void-950/70 text-white ring-1 ring-white/30">
            <Play className="h-6 w-6 fill-current" />
          </span>
        </span>
      </div>
      <div className="p-4">
        <h4 className="line-clamp-2 text-sm font-semibold text-white">{video.title}</h4>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <MetricChip icon={<Eye className="h-3.5 w-3.5 text-neon-cyan" />}>
            {formatCompact(video.viewCount)}
          </MetricChip>
          <MetricChip icon={<Heart className="h-3.5 w-3.5 text-rose-300" />}>
            {formatCompact(video.likeCount)}
          </MetricChip>
          <MetricChip icon={<Zap className="h-3.5 w-3.5 text-neon-fuchsia" />}>
            {formatPercent(engagementOf(video))}
          </MetricChip>
          {date ? <MetricChip icon={<Clock3 className="h-3.5 w-3.5" />}>{date}</MetricChip> : null}
        </div>
      </div>
    </a>
  );
}

function ShortCard({ video }: { video: YoutubeVideo }) {
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${video.title} — ${formatInteger(video.viewCount)} просмотров, вовлечённость ${formatPercent(engagementOf(video))}`}
      className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-all duration-300 hover:border-neon-fuchsia/60 hover:shadow-[0_0_32px_-10px_rgba(232,121,249,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-fuchsia/70"
    >
      <div className="relative aspect-[9/16] overflow-hidden bg-void-800">
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-mist/50">
            <Scissors className="h-8 w-8" />
          </span>
        )}
        <span className="absolute top-2 left-2 rounded-md bg-rose-500/90 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
          Shorts
        </span>
        <span className="absolute right-2 bottom-2 rounded-md bg-void-950/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
          {formatDuration(video.durationSeconds)}
        </span>
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void-950/95 via-void-950/50 to-transparent p-2.5 pt-8">
          <span className="block truncate text-xs font-semibold text-white">{video.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-mist">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3 text-neon-cyan" /> {formatCompact(video.viewCount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3 w-3 text-neon-fuchsia" /> {formatPercent(engagementOf(video))}
            </span>
          </span>
        </span>
      </div>
    </a>
  );
}

/** Мини-график Shorts: столбики просмотров, высота нормирована на максимум. */
function ShortsChart({ videos }: { videos: YoutubeVideo[] }) {
  const maxViews = Math.max(0, ...videos.map((video) => video.viewCount));
  if (videos.length === 0) return null;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <h4 className="flex items-center gap-2 text-sm font-bold text-white">
        <BarChart3 className="h-4 w-4 text-neon-fuchsia" />
        Просмотры и вовлечённость Shorts
      </h4>
      <p className="mt-1 text-xs text-mist">
        Столбик — просмотры ролика, подпись под ним — Engagement Rate (лайки + комментарии).
      </p>
      <div className="mt-4 flex h-36 items-end gap-2 overflow-x-auto pb-1" role="img" aria-label="График просмотров Shorts">
        {videos.map((video) => {
          const height = maxViews > 0 ? Math.max(4, (video.viewCount / maxViews) * 100) : 4;
          return (
            <a
              key={video.id}
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${video.title}: ${formatInteger(video.viewCount)} просмотров, вовлечённость ${formatPercent(engagementOf(video))}`}
              className="group flex min-w-9 flex-1 flex-col items-center justify-end gap-1.5 self-stretch"
            >
              <span className="font-mono text-[10px] font-semibold text-neon-cyan opacity-0 transition-opacity group-hover:opacity-100">
                {formatCompact(video.viewCount)}
              </span>
              <span
                className="w-full rounded-t-md bg-gradient-to-t from-neon-violet via-neon-fuchsia to-neon-cyan shadow-[0_0_16px_-4px_rgba(232,121,249,0.8)] transition-all group-hover:brightness-125"
                style={{ height: `${height}%` }}
              />
              <span className="text-[10px] whitespace-nowrap text-mist">
                {formatPercent(engagementOf(video))}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function ChannelHeader({ channel }: { channel: YoutubeChannelStats }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {channel.avatarUrl ? (
        <img
          src={channel.avatarUrl}
          alt=""
          className="h-14 w-14 rounded-full border border-white/15 object-cover"
          loading="lazy"
        />
      ) : (
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-300">
          <Youtube className="h-7 w-7" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-xl font-bold text-white">{channel.title}</h3>
        <p className="truncate text-sm text-neon-cyan">{channel.handle}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <MetricChip icon={<Users className="h-3.5 w-3.5 text-neon-violet" />}>
            {channel.subscriberCount !== null
              ? `${formatInteger(channel.subscriberCount)} подписчиков`
              : 'подписчики скрыты'}
          </MetricChip>
          <MetricChip icon={<Eye className="h-3.5 w-3.5 text-neon-cyan" />}>
            {formatInteger(channel.totalViewCount)} просмотров
          </MetricChip>
          <MetricChip icon={<Video className="h-3.5 w-3.5 text-neon-fuchsia" />}>
            {formatInteger(channel.videoCount)} видео
          </MetricChip>
          <MetricChip icon={<BarChart3 className="h-3.5 w-3.5 text-neon-cyan" />}>
            ср. {formatCompact(channel.avgViews)} · ER {formatPercent(channel.engagementRate)}
          </MetricChip>
        </div>
      </div>
      {channel.url ? (
        <a
          href={channel.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-200 transition-all hover:scale-[1.02] hover:bg-rose-500/20"
        >
          <Youtube className="h-4 w-4" />
          Канал
        </a>
      ) : null}
    </div>
  );
}

function TotalsSummary({ totals }: { totals: YoutubeTotals }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <KpiCard label="Подписчики · все каналы" icon={<Users className="h-5 w-5" />} accentClass="bg-neon-violet/20">
        <p className="font-mono text-3xl font-black text-white">
          {totals.subscriberCount !== null ? formatInteger(totals.subscriberCount) : '—'}
        </p>
        <p className="mt-1 text-xs text-mist">
          по {totals.channelsCount} {totals.channelsCount === 1 ? 'каналу' : 'каналам'}
        </p>
      </KpiCard>
      <KpiCard label="Просмотры · все каналы" icon={<Eye className="h-5 w-5" />} accentClass="bg-neon-cyan/15">
        <p className="font-mono text-3xl font-black text-white">{formatInteger(totals.totalViewCount)}</p>
        <p className="mt-1 text-xs text-mist">{formatInteger(totals.videoCount)} видео суммарно</p>
      </KpiCard>
      <KpiCard label="Вовлечённость · ER" icon={<Zap className="h-5 w-5" />} accentClass="bg-neon-fuchsia/15">
        <p className="font-mono text-3xl font-black text-white">{formatPercent(totals.engagementRate)}</p>
        <p className="mt-1 text-xs text-mist">
          ср. {formatCompact(totals.avgViews)} просмотров · {formatCompact(totals.avgLikes)} лайков
        </p>
      </KpiCard>
    </div>
  );
}

function ChannelBody({ channel }: { channel: YoutubeChannelStats }) {
  const kind = effectiveKind(channel);
  const longVideos = channel.videos.filter((video) => !video.isShort);
  const shortVideos = channel.videos.filter((video) => video.isShort);

  // Канал Shorts целиком может оказаться длиннее 60 c у старых роликов —
  // тогда показываем его видео вертикальной витриной целиком.
  const shortsToShow = kind === 'shorts' && shortVideos.length === 0 ? channel.videos : shortVideos;
  const longToShow = kind !== 'shorts' && longVideos.length === 0 ? channel.videos : longVideos;

  if (channel.error) {
    return (
      <p className="rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-200/90">
        Не удалось загрузить канал {channel.handle}: {channel.error}
      </p>
    );
  }

  if (channel.videos.length === 0) {
    return <p className="text-sm text-mist">У этого канала пока нет публичных видео.</p>;
  }

  return (
    <div className="space-y-6">
      {kind === 'shorts' ? (
        <>
          <ShortsChart videos={shortsToShow} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {shortsToShow.map((video) => (
              <ShortCard key={video.id} video={video} />
            ))}
          </div>
        </>
      ) : (
        <>
          {/* 16:9 крупная витрина: работает и для одного видео */}
          <div
            className={`grid gap-4 ${longToShow.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'}`}
          >
            {longToShow.map((video) => (
              <LongVideoCard key={video.id} video={video} />
            ))}
          </div>
          {shortVideos.length > 0 ? (
            <div>
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                <Scissors className="h-4 w-4 text-neon-fuchsia" />
                Shorts с этого канала
              </h4>
              <ShortsChart videos={shortVideos} />
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {shortVideos.map((video) => (
                  <ShortCard key={video.id} video={video} />
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="space-y-4" aria-label="Загрузка статистики YouTube">
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-[132px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.04] p-5">
        <div className="h-14 w-64 rounded-full bg-white/10" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="aspect-video rounded-xl bg-white/[0.08]" />
          <div className="aspect-video rounded-xl bg-white/[0.08]" />
        </div>
      </div>
    </div>
  );
}

export function YouTubeStatsSection({
  data,
  loading,
  configured,
  error,
  id = 'social-youtube-stats',
}: YouTubeStatsSectionProps) {
  const channels = useMemo(() => data?.channels ?? [], [data]);
  const tabs = useMemo(
    () =>
      channels.map((channel) => ({
        channel,
        kind: effectiveKind(channel),
      })),
    [channels],
  );

  const defaultTabKey = tabs[0] ? `${tabs[0].channel.handle}-${tabs[0].kind}` : '';
  const [activeKey, setActiveKey] = useState(defaultTabKey);

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((tab) => `${tab.channel.handle}-${tab.kind}` === activeKey)) {
      setActiveKey(`${tabs[0].channel.handle}-${tabs[0].kind}`);
    }
  }, [tabs, activeKey]);

  const activeTab =
    tabs.find((tab) => `${tab.channel.handle}-${tab.kind}` === activeKey) ?? tabs[0];
  const resolvedActiveKey = activeTab ? `${activeTab.channel.handle}-${activeTab.kind}` : '';

  return (
    <section id={id} aria-labelledby="youtube-stats-heading" className="scroll-mt-36 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-rose-300 uppercase">
            YouTube · аналитика
          </p>
          <h2 id="youtube-stats-heading" className="text-3xl font-bold text-white sm:text-4xl">
            Видео <span className="text-neon-fuchsia">и Shorts</span>
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
            Каверы и длинные видео с основного канала — широкой витриной 16:9, короткие
            вертикальные ролики с канала Shorts — сеткой 9:16.
          </p>
        </div>
        <span
          title={error ?? undefined}
          className={[
            'inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wider uppercase',
            configured
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              : loading
                ? 'border-neon-violet/35 bg-neon-violet/10 text-neon-fuchsia'
                : 'border-white/10 bg-white/[0.04] text-mist',
          ].join(' ')}
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Youtube className="h-3.5 w-3.5" />}
          {loading ? 'синхронизация' : configured ? 'YouTube API' : 'нет данных'}
        </span>
      </div>

      <div className="mt-8">
        {loading ? (
          <StatsSkeleton />
        ) : !configured || !data ? (
          <GlassCard className="text-center">
            <Youtube className="mx-auto h-10 w-10 text-rose-300" />
            <h3 className="mt-4 text-lg font-bold text-white">Статистика YouTube пока недоступна</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
              {error ??
                'Подключите YOUTUBE_API_KEY в настройках Worker-а — здесь появятся подписчики, просмотры и свежие ролики обоих каналов.'}
            </p>
          </GlassCard>
        ) : (
          <>
            <TotalsSummary totals={data.totals} />

            {tabs.length > 1 ? (
              <div
                role="tablist"
                aria-label="Каналы YouTube"
                className="scrollbar-none mt-6 flex gap-2 overflow-x-auto pb-1"
              >
                {tabs.map((tab) => {
                  const key = `${tab.channel.handle}-${tab.kind}`;
                  const isActive = key === resolvedActiveKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveKey(key)}
                      className={[
                        'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70',
                        isActive
                          ? 'border-rose-500/60 bg-rose-500/15 text-white shadow-[0_0_24px_-8px_rgba(244,63,94,0.9)]'
                          : 'border-white/10 bg-white/[0.04] text-mist hover:border-white/25 hover:text-white',
                      ].join(' ')}
                    >
                      {tab.kind === 'shorts' ? (
                        <Scissors className="h-4 w-4" />
                      ) : (
                        <Video className="h-4 w-4" />
                      )}
                      {tab.channel.label}
                      <span className="text-xs font-normal opacity-70">{tab.channel.handle}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {activeTab ? (
              <GlassCard className="mt-4">
                <ChannelHeader channel={activeTab.channel} />
                <div className="mt-6">
                  <ChannelBody channel={activeTab.channel} />
                </div>
              </GlassCard>
            ) : (
              <p className="mt-6 text-sm text-mist">Каналы не настроены.</p>
            )}

            {/* При одном канале переключатель не нужен, при двух вкладки выше
                показывают по одному каналу за раз; сводка totals — общая. */}
          </>
        )}
      </div>
    </section>
  );
}
