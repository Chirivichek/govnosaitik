import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Activity,
  CalendarClock,
  Clapperboard,
  Clock3,
  Gamepad2,
  Loader2,
  Radio,
  Sparkles,
  Twitch,
  Users,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { useSiteContent } from '../../context/SiteContentContext';
import { useTwitchLive } from '../../hooks/useTwitchLive';
import {
  useTwitchStats,
  type TwitchStats,
  type TwitchStatsCategory,
} from '../../hooks/useTwitchStats';
import {
  formatCountdown,
  formatScheduledDate,
  getNextScheduledStream,
} from '../../lib/nextStream';

interface TwitchStatsSectionProps {
  channel: string;
}

interface TwitchStatsViewProps {
  stats: TwitchStats | null;
  loading: boolean;
  configured: boolean;
  error: string | null;
  /** Якорь секции для sticky-навигатора на /analytics. */
  id?: string;
}

type Accent = 'violet' | 'cyan' | 'fuchsia' | 'rose';

const accentStyles: Record<
  Accent,
  { icon: string; glow: string; bar: string; text: string }
> = {
  violet: {
    icon: 'border-neon-violet/35 bg-neon-violet/10 text-neon-fuchsia',
    glow: 'bg-neon-violet/20',
    bar: 'from-neon-violet via-neon-fuchsia to-neon-cyan',
    text: 'text-neon-fuchsia',
  },
  cyan: {
    icon: 'border-neon-cyan/35 bg-neon-cyan/10 text-neon-cyan',
    glow: 'bg-neon-cyan/15',
    bar: 'from-neon-cyan via-neon-violet to-neon-fuchsia',
    text: 'text-neon-cyan',
  },
  fuchsia: {
    icon: 'border-neon-fuchsia/35 bg-neon-fuchsia/10 text-neon-fuchsia',
    glow: 'bg-neon-fuchsia/15',
    bar: 'from-neon-fuchsia via-neon-violet to-neon-cyan',
    text: 'text-neon-fuchsia',
  },
  rose: {
    icon: 'border-rose-400/35 bg-rose-500/10 text-rose-300',
    glow: 'bg-rose-500/15',
    bar: 'from-rose-400 via-neon-fuchsia to-neon-violet',
    text: 'text-rose-300',
  },
};

const integerFormatter = new Intl.NumberFormat('ru-RU');
const decimalFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const percentFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 1,
});

function formatInteger(value: number): string {
  return integerFormatter.format(Math.max(0, Math.round(value)));
}

function formatHours(value: number): string {
  return decimalFormatter.format(Math.max(0, value));
}

function formatPercent(value: number): string {
  return `${percentFormatter.format(Math.max(0, Math.min(100, value)))}%`;
}

function formatClipCount(value: number): string {
  const count = Math.max(0, Math.round(value));
  const abs = count % 100;
  const last = count % 10;
  const word =
    last === 1 && abs !== 11
      ? 'клип'
      : last >= 2 && last <= 4 && !(abs >= 12 && abs <= 14)
        ? 'клипа'
        : 'клипов';

  return `${formatInteger(count)} ${word}`;
}

function useCountUp(target: number, enabled: boolean, duration = 1200): number {
  const [value, setValue] = useState(0);
  const previousRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      previousRef.current = 0;
      setValue(0);
      return;
    }

    const from = previousRef.current;
    const to = target;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      previousRef.current = to;
      setValue(to);
      return;
    }

    let frameId = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(from + (to - from) * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousRef.current = to;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [duration, enabled, target]);

  return value;
}

function StatCard({
  label,
  icon,
  accent,
  children,
  className = '',
}: {
  label: string;
  icon: ReactNode;
  accent: Accent;
  children: ReactNode;
  className?: string;
}) {
  const styles = accentStyles[accent];

  return (
    <GlassCard
      className={`group relative min-h-[196px] overflow-hidden !p-5 ${className}`}
    >
      <span
        className={`pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full blur-3xl ${styles.glow}`}
      />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-bold tracking-[0.2em] text-mist uppercase">
            {label}
          </p>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${styles.icon}`}
          >
            {icon}
          </span>
        </div>
        <div className="mt-4 flex flex-1 flex-col">{children}</div>
      </div>
    </GlassCard>
  );
}

function StatCardSkeleton({ accent }: { accent: Accent }) {
  const styles = accentStyles[accent];

  return (
    <GlassCard className="relative min-h-[196px] overflow-hidden !p-5">
      <span
        className={`pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full blur-3xl ${styles.glow}`}
      />
      <div className="relative animate-pulse">
        <div className="flex items-start justify-between gap-3">
          <div className="h-2.5 w-28 rounded-full bg-white/10" />
          <div className="h-9 w-9 rounded-xl bg-white/10" />
        </div>
        <div className="mt-5 h-9 w-32 rounded-lg bg-white/[0.12]" />
        <div className="mt-3 h-2.5 w-40 rounded-full bg-white/[0.08]" />
        <div className="mt-4 h-2.5 w-full rounded-full bg-white/[0.07]" />
      </div>
    </GlassCard>
  );
}

function ProgressBar({
  value,
  label,
  meta,
}: {
  value: number;
  label: string;
  meta: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-mist">{label}</span>
        <span className="shrink-0 font-semibold text-neon-cyan">{meta}</span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full border border-white/10 bg-void-950/80"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-label={label}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-neon-violet via-neon-fuchsia to-neon-cyan shadow-[0_0_16px_-2px_rgba(232,121,249,0.9)] transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function CategoryBar({
  category,
  index,
}: {
  category: TwitchStatsCategory;
  index: number;
}) {
  const animated = useCountUp(category.percentage, true, 1000);
  const palette = [
    'from-neon-fuchsia via-neon-violet to-neon-cyan',
    'from-neon-cyan via-neon-violet to-neon-fuchsia',
    'from-rose-400 via-neon-fuchsia to-neon-violet',
  ];
  const bar = palette[index] ?? palette[0];

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[10px] font-black text-neon-cyan">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="truncate text-sm font-semibold text-ink">
            {category.name}
          </span>
        </div>
        <span className="shrink-0 font-mono text-sm font-bold text-neon-fuchsia">
          {formatPercent(category.percentage)}
        </span>
      </div>

      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full border border-white/10 bg-void-950/80"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(category.percentage)}
        aria-label={`${category.name}: ${formatPercent(category.percentage)}`}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r ${bar} shadow-[0_0_18px_-2px_rgba(232,121,249,0.85)]`}
          style={{ width: `${Math.max(0, Math.min(100, animated))}%` }}
        />
      </div>

      <p className="mt-1.5 text-[11px] text-mist/70">
        {formatClipCount(category.count)} в топ-30
      </p>
    </div>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      {[0, 1, 2].map((item) => (
        <div key={item}>
          <div className="flex items-center justify-between gap-4">
            <div className="h-3 w-40 rounded-full bg-white/10" />
            <div className="h-3 w-12 rounded-full bg-white/10" />
          </div>
          <div className="mt-2.5 h-2.5 w-full rounded-full bg-white/[0.07]" />
        </div>
      ))}
    </div>
  );
}

function StatsPlaceholder({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col justify-end">
      <p className="text-3xl font-black tracking-tight text-mist/45">—</p>
      <p className="mt-2 text-xs leading-relaxed text-mist/60">{children}</p>
    </div>
  );
}

function FollowersCard({
  stats,
  loading,
  goal,
  goalLabel,
}: {
  stats: TwitchStats | null;
  loading: boolean;
  goal: number;
  goalLabel: string;
}) {
  const followers = stats?.followersTotal ?? null;
  const animatedFollowers = useCountUp(followers ?? 0, Boolean(stats), 1400);
  const targetProgress =
    goal > 0 && followers !== null
      ? Math.min(100, (followers / goal) * 100)
      : 0;
  const animatedProgress = useCountUp(targetProgress, Boolean(stats), 1400);
  const remaining = goal > 0 && followers !== null ? Math.max(0, goal - followers) : 0;

  if (loading) return <StatCardSkeleton accent="violet" />;

  return (
    <StatCard label="Фолловеры Twitch" accent="violet" icon={<Users className="h-5 w-5" />}>
      {stats && followers !== null ? (
        <>
          <p className="font-mono text-4xl font-black tracking-tight text-white">
            {formatInteger(animatedFollowers)}
          </p>
          <p className="mt-1 text-xs text-mist">
            {goal > 0
              ? remaining > 0
                ? `До цели осталось ${formatInteger(remaining)}`
                : 'Цель достигнута — можно праздновать!'
              : 'Цель по фолловерам пока не задана'}
          </p>

          {goal > 0 ? (
            <div className="mt-auto pt-5">
              <ProgressBar
                value={animatedProgress}
                label={goalLabel || 'Цель канала'}
                meta={formatPercent(animatedProgress)}
              />
              <p className="mt-2 text-[11px] text-mist/60">
                {formatInteger(followers)} / {formatInteger(goal)}
              </p>
            </div>
          ) : null}
        </>
      ) : (
        <StatsPlaceholder>
          Счётчик фолловеров временно недоступен. Прогресс цели появится, когда Twitch API вернёт данные.
        </StatsPlaceholder>
      )}
    </StatCard>
  );
}

function StreamsCard({
  stats,
  loading,
}: {
  stats: TwitchStats | null;
  loading: boolean;
}) {
  const animatedHours = useCountUp(stats?.hoursLast30Days ?? 0, Boolean(stats), 1400);

  if (loading) return <StatCardSkeleton accent="cyan" />;

  return (
    <StatCard label="Эфиры за 30 дней" accent="cyan" icon={<Radio className="h-5 w-5" />}>
      {stats ? (
        <>
          <p className="font-mono text-4xl font-black tracking-tight text-white">
            {formatHours(animatedHours)}
            <span className="ml-1 text-lg font-bold text-neon-cyan">ч</span>
          </p>
          <p className="mt-1 text-xs text-mist">суммарно в эфире</p>
          <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5 pt-5 text-xs text-mist">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-neon-cyan" />
              {formatInteger(stats.streamsLast30Days)} стримов
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5 text-neon-violet" />≈{' '}
              {formatHours(stats.avgStreamHours)} ч / эфир
            </span>
          </div>
        </>
      ) : (
        <StatsPlaceholder>
          Статистика эфиров появится, когда Twitch API будет доступен.
        </StatsPlaceholder>
      )}
    </StatCard>
  );
}

function ClipsCard({
  stats,
  loading,
}: {
  stats: TwitchStats | null;
  loading: boolean;
}) {
  const animatedViews = useCountUp(stats?.totalClipViews ?? 0, Boolean(stats), 1400);

  if (loading) return <StatCardSkeleton accent="fuchsia" />;

  return (
    <StatCard
      label="Просмотры клипов"
      accent="fuchsia"
      icon={<Clapperboard className="h-5 w-5" />}
    >
      {stats ? (
        <>
          <p className="font-mono text-4xl font-black tracking-tight text-white">
            {formatInteger(animatedViews)}
          </p>
          <p className="mt-1 text-xs text-mist">просмотров в топ-30</p>
          <div className="mt-auto flex items-center gap-2 pt-5 text-xs text-mist/70">
            <Sparkles className="h-3.5 w-3.5 text-neon-fuchsia" />
            Суммарно по 30 самым популярным клипам канала
          </div>
        </>
      ) : (
        <StatsPlaceholder>
          Клипы и просмотры подтянутся автоматически из Twitch Helix.
        </StatsPlaceholder>
      )}
    </StatCard>
  );
}

function NextStreamCard({
  schedule,
  isLive,
  uptime,
}: {
  schedule: ReturnType<typeof useSiteContent>['config']['schedule'];
  isLive: boolean;
  uptime: string | null;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const nextStream = useMemo(
    () => getNextScheduledStream(schedule, now),
    [now, schedule],
  );

  return (
    <StatCard
      label="До следующего стрима"
      accent="rose"
      icon={<CalendarClock className="h-5 w-5" />}
    >
      {isLive ? (
        <div className="flex flex-1 flex-col justify-end">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
            </span>
            <p className="text-2xl font-black tracking-tight text-rose-300">
              В эфире прямо сейчас!
            </p>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-mist">
            {uptime ? `Уже в эфире: ${uptime}` : 'Залетай на Twitch — сейчас самое интересное.'}
          </p>
        </div>
      ) : nextStream ? (
        <>
          <p className="font-mono text-3xl font-black tracking-tight text-white tabular-nums">
            {formatCountdown(nextStream.startsAt, now)}
          </p>
          <p className="mt-1 text-xs font-semibold text-neon-cyan">
            {formatScheduledDate(nextStream.startsAt, now)}
          </p>
          <div className="mt-auto pt-4">
            <p className="truncate text-sm font-semibold text-ink">
              {nextStream.entry.title}
            </p>
            <p className="mt-0.5 truncate text-xs text-mist">
              {nextStream.entry.game}
            </p>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-end">
          <p className="text-3xl font-black tracking-tight text-mist/45">Скоро</p>
          <p className="mt-2 text-xs leading-relaxed text-mist/60">
            Ближайший эфир ещё не запланирован. Загляни в расписание ниже.
          </p>
        </div>
      )}
    </StatCard>
  );
}

/**
 * Презентационный слой «Пульса канала»: только props, без запросов.
 * Данные приходят из `useTwitchStats` (страница /analytics или обёртка
 * `TwitchStatsSection`), визуал можно менять отдельно от загрузки.
 */
export function TwitchStatsView({ stats, loading, configured, error, id }: TwitchStatsViewProps) {
  const { config } = useSiteContent();
  const { isLive, uptime } = useTwitchLive();

  const followerGoal = config.twitch?.followerGoal ?? 0;
  const followerGoalLabel = config.twitch?.followerGoalLabel?.trim() ?? '';
  const topCategories = stats?.topCategories ?? [];

  return (
    <section
      id={id}
      aria-labelledby="twitch-pulse-heading"
      className={id ? 'scroll-mt-36 pt-14 pb-8' : 'pt-14 pb-8'}
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-neon-cyan uppercase">
              Живая статистика Twitch
            </p>
            <h2
              id="twitch-pulse-heading"
              className="text-3xl font-bold text-white sm:text-4xl"
            >
              Пульс <span className="text-neon-fuchsia">канала</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
              Фолловеры, эфиры за последние 30 дней, просмотры клипов и любимые
              категории — всё в одном неоновом пульсе.
            </p>
          </div>

          <span
            title={error ?? undefined}
            className={[
              'inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wider uppercase',
              configured
                ? 'border-neon-cyan/35 bg-neon-cyan/10 text-neon-cyan'
                : loading
                  ? 'border-neon-violet/35 bg-neon-violet/10 text-neon-fuchsia'
                  : 'border-white/10 bg-white/[0.04] text-mist',
            ].join(' ')}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Twitch className="h-3.5 w-3.5" />
            )}
            {loading ? 'синхронизация' : configured ? 'Twitch API' : 'нет данных'}
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FollowersCard
            stats={stats}
            loading={loading}
            goal={followerGoal}
            goalLabel={followerGoalLabel}
          />
          <StreamsCard stats={stats} loading={loading} />
          <ClipsCard stats={stats} loading={loading} />
          <NextStreamCard
            schedule={config.schedule}
            isLive={isLive}
            uptime={uptime}
          />
        </div>

        <GlassCard className="mt-4 overflow-hidden !p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <h3 className="flex items-center gap-2 font-bold text-white">
                <Gamepad2 className="h-5 w-5 text-neon-fuchsia" />
                Любимые категории эфиров
              </h3>
              <p className="mt-1 text-xs text-mist">
                Топ-3 по количеству среди 30 самых популярных клипов
              </p>
            </div>
            <span className="rounded-full border border-neon-violet/30 bg-neon-violet/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-neon-fuchsia uppercase">
              топ-3
            </span>
          </div>

          <div className="px-5 py-5">
            {loading ? (
              <CategoriesSkeleton />
            ) : topCategories.length > 0 ? (
              <div className="space-y-5">
                {topCategories.map((category, index) => (
                  <CategoryBar
                    key={`${category.name}-${index}`}
                    category={category}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm text-mist/70">
                <Gamepad2 className="h-5 w-5 shrink-0 text-mist/50" />
                {configured
                  ? 'В топ-30 клипах пока нет данных о категориях.'
                  : 'Категории появятся, когда Twitch API будет доступен.'}
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </section>
  );
}

/** Обёртка с загрузкой: тянет статистику сама и прокидывает в `TwitchStatsView`. */
export function TwitchStatsSection({ channel }: TwitchStatsSectionProps) {
  const { stats, loading, configured, error } = useTwitchStats(channel);
  return <TwitchStatsView stats={stats} loading={loading} configured={configured} error={error} />;
}
