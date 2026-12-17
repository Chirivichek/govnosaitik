import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TimelineBucket } from '../../hooks/useChatAnalytics';

/**
 * «Пульс эфира»: AreaChart по 5-минутным бакетам `timeline_buckets`
 * (сообщения и уникальные чаттеры). Презентационный компонент —
 * данные приходят из `useChatAnalytics` через секцию чата.
 */

interface PulseTooltipEntry {
  payload?: TimelineBucket;
}

function PulseTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: PulseTooltipEntry[];
  label?: string;
}) {
  const bucket = payload?.[0]?.payload;
  if (!active || !bucket) return null;

  const highlight = bucket.topMeme ?? bucket.topWord;

  return (
    <div className="rounded-xl border border-white/15 bg-void-950/95 px-3.5 py-2.5 shadow-[0_0_28px_-8px_rgba(139,92,246,0.9)] backdrop-blur-xl">
      <p className="text-xs font-bold tracking-wider text-neon-cyan uppercase">
        {label ?? bucket.label}
      </p>
      <p className="mt-1.5 text-sm text-white">
        Сообщений: <span className="font-mono font-bold">{bucket.messages}</span>
      </p>
      <p className="text-sm text-mist">
        Чаттеров: <span className="font-mono">{bucket.uniqueChatters}</span>
      </p>
      {highlight ? (
        <p className="mt-1 text-xs text-neon-fuchsia">
          {bucket.topMeme ? 'Мем момента: ' : 'Слово момента: '}
          <span className="font-semibold">{highlight}</span>
        </p>
      ) : null}
    </div>
  );
}

export function ChatPulseChart({ buckets }: { buckets: TimelineBucket[] }) {
  if (buckets.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-mist">
        Таймлайн эфира пока пуст — бот ещё не сохранил отрезки по 5 минут.
      </p>
    );
  }

  return (
    <div className="h-72 w-full" role="img" aria-label="График активности чата по пятиминуткам">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={buckets} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="chatPulseMessages" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.85} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.08} />
            </linearGradient>
            <linearGradient id="chatPulseUnique" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.7} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#a79fc2', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
            minTickGap={28}
          />
          <YAxis
            tick={{ fill: '#a79fc2', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={42}
            allowDecimals={false}
          />
          <Tooltip content={<PulseTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.25)' }} />
          <Area
            type="monotone"
            dataKey="messages"
            name="Сообщения"
            stroke="#a78bfa"
            strokeWidth={2}
            fill="url(#chatPulseMessages)"
            dot={false}
            activeDot={{ r: 4, fill: '#e879f9' }}
          />
          <Area
            type="monotone"
            dataKey="uniqueChatters"
            name="Уникальные чаттеры"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#chatPulseUnique)"
            dot={false}
            activeDot={{ r: 4, fill: '#22d3ee' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
