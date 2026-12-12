import { weekDays, type StreamEntry } from '../data/vtuberConfig';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ScheduledStream {
  entry: StreamEntry;
  startsAt: Date;
}

function parseTime(value: string): { hours: number; minutes: number } | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return { hours, minutes };
}

/**
 * Находит ближайший будущий слот со статусом `planned`.
 * Воскресный `time: '—'` и offline-слоты автоматически пропускаются.
 */
export function getNextScheduledStream(
  schedule: StreamEntry[],
  now = new Date(),
): ScheduledStream | null {
  const todayIndex = (now.getDay() + 6) % 7; // 0 = Понедельник
  const candidates: ScheduledStream[] = [];

  // Неделя + один день, чтобы найти следующий слот, если сегодняшний уже прошёл.
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = weekDays[(todayIndex + offset) % 7];
    if (!day) continue;

    for (const entry of schedule) {
      if (entry.day !== day || entry.status !== 'planned') continue;

      const time = parseTime(entry.time);
      if (!time) continue;

      const startsAt = new Date(now);
      startsAt.setDate(now.getDate() + offset);
      startsAt.setHours(time.hours, time.minutes, 0, 0);

      if (startsAt.getTime() > now.getTime()) {
        candidates.push({ entry, startsAt });
      }
    }
  }

  candidates.sort((left, right) => left.startsAt.getTime() - right.startsAt.getTime());
  return candidates[0] ?? null;
}

/** Форматирует оставшееся время как ЧЧ:ММ:СС. */
export function formatCountdown(target: Date, now = new Date()): string {
  const totalSeconds = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

/** Подпись к ближайшему эфиру: «Сегодня, 19:00», «Завтра, 18:30» и т.п. */
export function formatScheduledDate(target: Date, now = new Date()): string {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  );
  const dayDiff = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / DAY_MS);
  const time = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(target);

  if (dayDiff === 0) return `Сегодня, ${time}`;
  if (dayDiff === 1) return `Завтра, ${time}`;

  const date = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(target);

  return `${date}, ${time}`;
}
