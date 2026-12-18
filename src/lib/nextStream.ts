import { type StreamEntry } from '../data/vtuberConfig';
import {
  WEEKDAY_NAMES,
  getZonedParts,
  zonedCalendarDayNumber,
  zonedWallTimeToUtc,
  STREAMER_TIMEZONE,
  parseScheduleTime,
} from './scheduleTime';

export interface ScheduledStream {
  entry: StreamEntry;
  startsAt: Date;
}

/**
 * Находит ближайший будущий слот со статусом `planned`.
 *
 * Важно: `entry.day` + `entry.time` интерпретируются именно в часовом
 * поясе стримера (`STREAMER_TIMEZONE` = `America/Regina`, в UI — MT,
 * круглый год UTC−6 без DST) — момент старта переводится в UTC через
 * `zonedWallTimeToUtc`, поэтому обратный отсчёт точен в браузере
 * зрителя из любого пояса. Воскресный `time: '—'`
 * и offline-слоты автоматически пропускаются.
 */
export function getNextScheduledStream(
  schedule: StreamEntry[],
  now = new Date(),
): ScheduledStream | null {
  const todayParts = getZonedParts(now, STREAMER_TIMEZONE);
  const candidates: ScheduledStream[] = [];

  // Неделя + один день, чтобы найти следующий слот, если сегодняшний уже прошёл.
  for (let offset = 0; offset <= 7; offset += 1) {
    const date = new Date(
      Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + offset),
    );
    const dayIndex = (date.getUTCDay() + 6) % 7; // 0 = Понедельник
    const day = WEEKDAY_NAMES[dayIndex];
    if (!day) continue;

    for (const entry of schedule) {
      if (entry.day !== day || entry.status !== 'planned') continue;

      const time = parseScheduleTime(entry.time);
      if (!time) continue;

      const startUtc = zonedWallTimeToUtc(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate(),
        time.hours,
        time.minutes,
        STREAMER_TIMEZONE,
      );

      if (startUtc > now.getTime()) {
        candidates.push({ entry, startsAt: new Date(startUtc) });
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

/**
 * Подпись к ближайшему эфиру: «Сегодня, 19:00», «Завтра, 18:30» и т.п.
 * День и время показываются в поясе стримера (`America/Regina` по умолчанию,
 * можно переопределить третьим аргументом) — так подпись совпадает с тем,
 * что стример заполнил в расписании в MT.
 */
export function formatScheduledDate(
  target: Date,
  now = new Date(),
  timeZone: string = STREAMER_TIMEZONE,
): string {
  const dayDiff =
    zonedCalendarDayNumber(target, timeZone) - zonedCalendarDayNumber(now, timeZone);
  const time = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(target);

  if (dayDiff === 0) return `Сегодня, ${time}`;
  if (dayDiff === 1) return `Завтра, ${time}`;

  const date = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  }).format(target);

  return `${date}, ${time}`;
}
