/**
 * Конвертация расписания стримов между часовыми поясами (без зависимостей,
 * только `Intl.DateTimeFormat`).
 *
 * Источник правды — часовой пояс стримера Mountain Standard Time
 * (`America/Phoenix`): круглый год UTC−7, без перевода часов (Аризона
 * не переходит на летнее время). В админке и в `site_content` время
 * хранится как `{ day, time: 'HH:MM' }` именно в этом поясе. Зритель
 * на сайте может переключить отображение на MT, Киев (`Europe/Kyiv`)
 * или Москву (`Europe/Moscow`); слот при этом автоматически переезжает
 * в карточку нужного дня недели.
 *
 * Смещение считается для ближайшей будущей даты дня недели в поясе
 * стримера: сам стример всегда в UTC−7, а вот у Киева DST есть —
 * зимой вт 20:00 MT — это ср 05:00 по Киеву (разница +9 ч), летом —
 * ср 06:00 (+10 ч); до Москвы всегда +10 ч.
 */

/**
 * Часовой пояс стримера: Mountain Standard Time без DST — `America/Phoenix`
 * это MST круглый год (UTC−7), в отличие от `America/Denver`, где есть
 * летнее время. Расписание всегда задаётся в нём.
 */
export const STREAMER_TIMEZONE = 'America/Phoenix';

export type ScheduleTimezoneKey = 'mt' | 'kyiv' | 'msk';

export interface ScheduleTimezoneInfo {
  key: ScheduleTimezoneKey;
  iana: string;
  /** Короткая подпись для переключателя. */
  shortLabel: string;
  /** Полная подпись. */
  label: string;
}

export const SCHEDULE_TIMEZONES: Record<ScheduleTimezoneKey, ScheduleTimezoneInfo> = {
  mt: {
    key: 'mt',
    iana: STREAMER_TIMEZONE,
    shortLabel: 'MT',
    label: 'Mountain Standard Time (MT, UTC−7)',
  },
  kyiv: { key: 'kyiv', iana: 'Europe/Kyiv', shortLabel: 'Киев', label: 'Киев' },
  msk: { key: 'msk', iana: 'Europe/Moscow', shortLabel: 'МСК', label: 'Москва (МСК)' },
};

export const SCHEDULE_TIMEZONE_KEYS = Object.keys(SCHEDULE_TIMEZONES) as ScheduleTimezoneKey[];

/** Имена дней недели, понедельник = 0 (совпадают с `weekDays` в конфиге). */
export const WEEKDAY_NAMES = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
] as const;

/** Короткие подписи дней: «Понедельник» → «пн». */
export const WEEKDAY_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'] as const;

export type DayShift = -1 | 0 | 1;

export interface ConvertedScheduleSlot {
  day: string;
  time: string;
  dayShift: DayShift;
  originalDay: string;
  originalTime: string;
}

/** Минимальная структурная форма записи расписания (совместима с StreamEntry). */
export interface ScheduleSlotLike {
  day: string;
  time: string;
  status?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

interface ZoneParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number;
  minute: number;
  second: number;
}

/** Календарные части момента `instant` в заданном часовом поясе. */
export function getZonedParts(instant: Date, timeZone: string): ZoneParts {
  const parts = zonedFormatter(timeZone).formatToParts(instant);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    // hourCycle h23 иногда отдаёт 24 для полуночи в старых движках.
    hour: read('hour') % 24,
    minute: read('minute'),
    second: read('second'),
  };
}

/**
 * Переводит wall-time (`YYYY-MM-DD HH:MM`) в конкретном поясе в UTC-millis.
 * Итеративный метод по офсету из `Intl`: угадываем UTC, снимаем офсет
 * пояса в этой точке, уточняем — так DST учитывается автоматически.
 * Для неоднозначного/несуществующего локального времени (переходы часов
 * в районе 02:00) берётся последняя итерация — расписание вечером не страдает.
 */
export function zonedWallTimeToUtc(
  year: number,
  month: number, // 1..12
  day: number,
  hours: number,
  minutes: number,
  timeZone: string,
): number {
  const wallAsUtc = Date.UTC(year, month - 1, day, hours, minutes, 0);
  let utcGuess = wallAsUtc;

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const parts = getZonedParts(new Date(utcGuess), timeZone);
    const partsAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    const offset = partsAsUtc - utcGuess;
    const nextGuess = wallAsUtc - offset;
    if (nextGuess === utcGuess) break;
    utcGuess = nextGuess;
  }

  return utcGuess;
}

/** Разбирает `HH:MM`; `—`, пустая строка и мусор → `null`. */
export function parseScheduleTime(
  value: string,
): { hours: number; minutes: number } | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

function formatTime(hours: number, minutes: number): string {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Индекс дня недели из полного русского названия (и коротких форм). */
export function weekdayIndexByName(day: string): number {
  const normalized = day.trim().toLowerCase();
  const byName = WEEKDAY_NAMES.findIndex(
    (name) => name.toLowerCase() === normalized,
  );
  if (byName >= 0) return byName;
  const byShort = (WEEKDAY_SHORT as readonly string[]).findIndex(
    (name) => name === normalized,
  );
  return byShort;
}

/** Короткая подпись дня: «Вторник» → «вт». */
export function weekdayShortLabel(day: string): string {
  const index = weekdayIndexByName(day);
  return index >= 0 ? WEEKDAY_SHORT[index] : day.trim().toLowerCase().slice(0, 2);
}

/** Индекс сегодняшнего дня недели (0 = понедельник) в указанном поясе. */
export function todayIndexInTimezone(
  target: ScheduleTimezoneKey | string,
  now = new Date(),
): number {
  const timeZone = resolveTimezone(target);
  const parts = getZonedParts(now, timeZone);
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
  return (weekday + 6) % 7;
}

/**
 * Календарная дата (UTC-полночь как порядковый номер дня) в поясе `timeZone`
 * для момента `instant` — удобна для сдвигов дней и «сегодня/завтра».
 */
export function zonedCalendarDayNumber(instant: Date, timeZone: string): number {
  const parts = getZonedParts(instant, timeZone);
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / DAY_MS);
}

/** Принимает ключ (`mt`/`kyiv`/`msk`) или готовый IANA-пояс, возвращает IANA. */
export function resolveTimezone(target: ScheduleTimezoneKey | string): string {
  const normalized = target.trim();
  const byKey = SCHEDULE_TIMEZONES[normalized as ScheduleTimezoneKey];
  return byKey ? byKey.iana : normalized || STREAMER_TIMEZONE;
}

/**
 * Ближайшее будущее наступление слота в поясе стримера как UTC-millis:
 * сегодняшняя дата в `America/Phoenix` + сдвиг до нужного дня недели;
 * если это время сегодня уже прошло — тот же день недели через неделю.
 * Пояс стримера фиксирован в UTC−7, поэтому момент старта от сезона не зависит.
 */
export function nextOccurrenceUtc(
  day: string,
  time: string,
  now = new Date(),
): number | null {
  const sourceIndex = weekdayIndexByName(day);
  const parsed = parseScheduleTime(time);
  if (sourceIndex < 0 || !parsed) return null;

  const todayParts = getZonedParts(now, STREAMER_TIMEZONE);
  const todayWeekday =
    (new Date(Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day)).getUTCDay() +
      6) %
    7;
  const deltaDays = (sourceIndex - todayWeekday + 7) % 7;

  const candidateDate = new Date(
    Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + deltaDays),
  );
  let candidateUtc = zonedWallTimeToUtc(
    candidateDate.getUTCFullYear(),
    candidateDate.getUTCMonth() + 1,
    candidateDate.getUTCDate(),
    parsed.hours,
    parsed.minutes,
    STREAMER_TIMEZONE,
  );

  if (candidateUtc <= now.getTime()) {
    candidateUtc = zonedWallTimeToUtc(
      candidateDate.getUTCFullYear(),
      candidateDate.getUTCMonth() + 1,
      candidateDate.getUTCDate() + 7,
      parsed.hours,
      parsed.minutes,
      STREAMER_TIMEZONE,
    );
  }

  return candidateUtc;
}

function normalizeDayShift(rawShift: number): DayShift {
  let shift = rawShift;
  if (shift > 3) shift -= 7;
  if (shift < -3) shift += 7;
  if (shift > 1) return 1;
  if (shift < -1) return -1;
  return shift as DayShift;
}

/**
 * Конвертирует слот `(day, 'HH:MM' в поясе стримера)` в целевой пояс:
 * возвращает день недели и время в целевом поясе плюс `dayShift`
 * (-1/0/1) — на сколько дней уехал момент через полночь.
 * Невалидные день/время возвращаются как есть с `dayShift: 0`.
 */
export function convertScheduleSlot(
  day: string,
  time: string,
  targetTz: ScheduleTimezoneKey | string,
  now = new Date(),
): ConvertedScheduleSlot {
  const unchanged: ConvertedScheduleSlot = {
    day,
    time,
    dayShift: 0,
    originalDay: day,
    originalTime: time,
  };

  const sourceIndex = weekdayIndexByName(day);
  if (sourceIndex < 0 || !parseScheduleTime(time)) return unchanged;

  const targetZone = resolveTimezone(targetTz);
  if (targetZone === STREAMER_TIMEZONE) return unchanged;

  const instantUtc = nextOccurrenceUtc(day, time, now);
  if (instantUtc === null) return unchanged;

  const parts = getZonedParts(new Date(instantUtc), targetZone);
  const targetWeekday =
    (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() + 6) % 7;
  const targetDay = WEEKDAY_NAMES[targetWeekday];

  return {
    day: targetDay,
    time: formatTime(parts.hour, parts.minute),
    dayShift: normalizeDayShift(targetWeekday - sourceIndex),
    originalDay: day,
    originalTime: time,
  };
}

/**
 * Конвертирует запись расписания целиком. `offline`-слоты и слоты
 * с невалидным временем не трогает (возвращает как есть), чтобы
 * выходные карточки оставались на своих днях.
 */
export function convertScheduleEntry(
  entry: ScheduleSlotLike,
  targetTz: ScheduleTimezoneKey | string,
  now = new Date(),
): ConvertedScheduleSlot {
  if (entry.status && entry.status !== 'planned') {
    return {
      day: entry.day,
      time: entry.time,
      dayShift: 0,
      originalDay: entry.day,
      originalTime: entry.time,
    };
  }
  return convertScheduleSlot(entry.day, entry.time, targetTz, now);
}

/**
 * Подпись исходного слота для плашки при сдвиге дня:
 * `по МТ: вт 20:00`.
 */
export function formatOriginalSlotHint(converted: ConvertedScheduleSlot): string {
  return `по МТ: ${weekdayShortLabel(converted.originalDay)} ${converted.originalTime}`;
}
