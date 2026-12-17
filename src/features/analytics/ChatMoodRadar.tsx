import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import type { MoodStats } from '../../hooks/useChatAnalytics';

/**
 * «Радар настроения»: пятиугольник по осям `mood_stats`
 * (Смех / Хайп / Вопросы / Милота / Пасты). Значения нормированы
 * к процентам от самой большой оси, чтобы форма читалась при любых
 * масштабах счётчиков. Презентационный компонент на props.
 */

const AXES: Array<{ key: keyof MoodStats; label: string }> = [
  { key: 'laugh', label: 'Смех' },
  { key: 'hype', label: 'Хайп' },
  { key: 'questions', label: 'Вопросы' },
  { key: 'cute', label: 'Милота' },
  { key: 'pasta', label: 'Пасты' },
];

export function ChatMoodRadar({ mood }: { mood: MoodStats }) {
  const max = Math.max(0, ...AXES.map((axis) => mood[axis.key]));

  if (max <= 0) {
    return (
      <p className="py-10 text-center text-sm text-mist">
        Настроение чата пока не измерено — оно появится после первых эфиров.
      </p>
    );
  }

  const data = AXES.map((axis) => ({
    axis: axis.label,
    value: Math.round((mood[axis.key] / max) * 100),
    raw: mood[axis.key],
  }));

  return (
    <div className="h-64 w-full" role="img" aria-label="Радар настроения чата">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgba(255,255,255,0.14)" />
          <PolarAngleAxis
            dataKey="axis"
            tick={{ fill: '#efeaf9', fontSize: 12, fontWeight: 600 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: '#a79fc2', fontSize: 10 }}
            tickCount={5}
            axisLine={false}
          />
          <Radar
            name="Настроение чата"
            dataKey="value"
            stroke="#e879f9"
            strokeWidth={2}
            fill="#8b5cf6"
            fillOpacity={0.38}
            dot={{ r: 3, fill: '#22d3ee' }}
          />
        </RadarChart>
      </ResponsiveContainer>
      <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-mist">
        {data.map((item) => (
          <li key={item.axis}>
            {item.axis}: <span className="font-mono font-semibold text-white">{item.raw}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
