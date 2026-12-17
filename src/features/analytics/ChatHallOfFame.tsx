import { Crown, Flame, Trophy } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import {
  averageMessageLength,
  type ChatViewer,
} from '../../hooks/useChatAnalytics';

/**
 * «Зал славы» зрителей чата (`chat_viewer_stats`): топ-10 по сообщениям,
 * бейджи ролей MOD/SUB, средняя длина сообщения, мини-карточки
 * «Первонах эфиров» и самого долгого текущего стрика.
 * Презентационный компонент на props.
 */

const TOP_LIMIT = 10;

function RoleBadges({ viewer }: { viewer: ChatViewer }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      {viewer.isModerator ? (
        <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-emerald-300 ring-1 ring-emerald-400/40">
          MOD
        </span>
      ) : null}
      {viewer.isSubscriber ? (
        <span className="rounded-md bg-neon-violet/25 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-neon-fuchsia ring-1 ring-neon-violet/50">
          SUB
        </span>
      ) : null}
    </span>
  );
}

function StreakChip({ streak }: { streak: number }) {
  if (streak <= 0) return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-orange-400/40 bg-orange-400/10 px-2 py-0.5 text-[11px] font-semibold text-orange-200"
      title="Текущий стрик посещений"
    >
      <Flame className="h-3 w-3" />
      {streak}
    </span>
  );
}

function SpotlightCard({
  title,
  viewer,
  metric,
  icon,
}: {
  title: string;
  viewer: ChatViewer;
  metric: string;
  icon: React.ReactNode;
}) {
  return (
    <GlassCard className="relative overflow-hidden !p-4">
      <span className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-neon-fuchsia/15 blur-3xl" />
      <div className="relative">
        <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-mist uppercase">
          {icon}
          {title}
        </p>
        <p className="mt-2 truncate text-base font-bold text-white">{viewer.displayName}</p>
        <p className="truncate text-xs text-mist">@{viewer.username}</p>
        <p className="mt-1.5 text-sm font-semibold text-neon-cyan">{metric}</p>
      </div>
    </GlassCard>
  );
}

export function ChatHallOfFame({ viewers }: { viewers: ChatViewer[] }) {
  if (viewers.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-mist">
        Зал славы пока пуст — первые легенды чата появятся после эфиров.
      </p>
    );
  }

  const top = [...viewers]
    .sort(
      (left, right) =>
        right.totalMessages - left.totalMessages ||
        right.streamsAttended - left.streamsAttended,
    )
    .slice(0, TOP_LIMIT);

  const firstChatChampion = [...viewers].sort(
    (left, right) =>
      right.firstChatCount - left.firstChatCount ||
      right.totalMessages - left.totalMessages,
  )[0];

  const streakChampion = [...viewers].sort(
    (left, right) =>
      right.currentStreak - left.currentStreak || right.totalMessages - left.totalMessages,
  )[0];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {firstChatChampion && firstChatChampion.firstChatCount > 0 ? (
          <SpotlightCard
            title="Первонах эфиров"
            viewer={firstChatChampion}
            metric={`первым написал чат ${firstChatChampion.firstChatCount} раз`}
            icon={<Crown className="h-3.5 w-3.5 text-amber-300" />}
          />
        ) : (
          <GlassCard className="!p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-mist uppercase">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              Первонах эфиров
            </p>
            <p className="mt-2 text-sm text-mist">Пока никто не успел первым написать в чат.</p>
          </GlassCard>
        )}

        {streakChampion && streakChampion.currentStreak > 0 ? (
          <SpotlightCard
            title="Самый длинный текущий стрик"
            viewer={streakChampion}
            metric={
              streakChampion.currentStreak === 1
                ? 'стрик 1 эфир — начало положено!'
                : `стрик ${streakChampion.currentStreak} эфиров подряд`
            }
            icon={<Flame className="h-3.5 w-3.5 text-orange-300" />}
          />
        ) : (
          <GlassCard className="!p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-mist uppercase">
              <Flame className="h-3.5 w-3.5 text-orange-300" />
              Текущие стрики
            </p>
            <p className="mt-2 text-sm text-mist">Стрики появятся, когда зрители начнут ходить подряд.</p>
          </GlassCard>
        )}
      </div>

      <ul className="mt-5 divide-y divide-white/[0.06]">
        {top.map((viewer, index) => {
          const avgLength = averageMessageLength(viewer);
          return (
            <li key={viewer.username} className="flex items-center gap-3 py-3">
              <span
                className={[
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black',
                  index === 0
                    ? 'border-amber-300/50 bg-amber-300/15 text-amber-200'
                    : 'border-white/10 bg-white/[0.04] text-mist',
                ].join(' ')}
              >
                {index === 0 ? <Trophy className="h-4 w-4" /> : String(index + 1).padStart(2, '0')}
              </span>

              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold text-white">{viewer.displayName}</span>
                  <RoleBadges viewer={viewer} />
                  <StreakChip streak={viewer.currentStreak} />
                  {viewer.firstChatCount > 0 ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                      title="Сколько раз первым написал в чат"
                    >
                      <Crown className="h-3 w-3" />
                      первонах ×{viewer.firstChatCount}
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-mist">
                  @{viewer.username}
                  {viewer.streamsAttended > 0
                    ? ` · эфиров: ${viewer.streamsAttended}`
                    : ''}
                  {viewer.maxStreak > 0 ? ` · макс. стрик: ${viewer.maxStreak}` : ''}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-mono text-sm font-bold text-white">
                  {viewer.totalMessages.toLocaleString('ru-RU')}
                </p>
                <p className="text-[11px] text-mist">
                  ср. {avgLength > 0 ? avgLength.toLocaleString('ru-RU') : '—'} симв.
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
