import { GlassCard } from '../../components/GlassCard';
import type { StreamEntry } from '../../data/vtuberConfig';
import { inputClass } from './formStyles';

interface AdminScheduleTabProps {
  schedule: StreamEntry[];
  onChange: (schedule: StreamEntry[]) => void;
}

export function AdminScheduleTab({ schedule, onChange }: AdminScheduleTabProps) {
  const updateEntry = (index: number, patch: Partial<StreamEntry>) => {
    onChange(
      schedule.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry,
      ),
    );
  };

  return (
    <GlassCard>
      <h2 className="mb-2 text-xl font-bold text-white">Расписание стримов</h2>
      <p className="mb-3 rounded-xl border border-neon-cyan/30 bg-neon-cyan/[0.06] px-4 py-3 text-sm leading-relaxed text-cyan-100/90">
        Время указывается в часовом поясе стримера — Mountain Standard Time
        (без перевода часов, UTC-7). На сайте зрители смогут переключить его
        на Киев или МСК.
      </p>
      <p className="mb-5 text-sm text-mist">
        Для выходного дня выберите статус «Офлайн» — карточка будет стилизована
        соответствующим образом.
      </p>

      <div className="space-y-3">
        {schedule.map((entry, index) => (
          <div
            key={entry.day}
            className="grid gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:grid-cols-[120px_90px_1fr_1fr_150px] sm:items-center"
          >
            <span className="text-sm font-semibold text-ink">{entry.day}</span>
            <input
              value={entry.time}
              onChange={(event) => updateEntry(index, { time: event.target.value })}
              placeholder="19:00"
              aria-label={`Время: ${entry.day}`}
              className={inputClass}
            />
            <input
              value={entry.title}
              onChange={(event) => updateEntry(index, { title: event.target.value })}
              placeholder="Название стрима"
              aria-label={`Стрим: ${entry.day}`}
              className={inputClass}
            />
            <input
              value={entry.game}
              onChange={(event) => updateEntry(index, { game: event.target.value })}
              placeholder="Игра / категория"
              aria-label={`Игра: ${entry.day}`}
              className={inputClass}
            />
            <select
              value={entry.status}
              onChange={(event) =>
                updateEntry(index, {
                  status: event.target.value as StreamEntry['status'],
                })
              }
              aria-label={`Статус: ${entry.day}`}
              className={inputClass}
            >
              <option value="planned">Запланировано</option>
              <option value="offline">Офлайн / выходной</option>
            </select>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
