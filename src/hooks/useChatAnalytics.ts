import { useEffect, useMemo, useState } from 'react';
import { describeSupabaseError, supabase } from '../lib/supabase';

/**
 * Слой данных Twitch-чата из Supabase (таблицы C#-бота `twitch-chat-tracker`):
 * `chat_stream_sessions` — по строке на эфир, `chat_viewer_stats` —
 * накопительная статистика зрителей.
 *
 * Хук изолирован от вёрстки: сам ходит в Supabase, нормализует JSONB-поля
 * бота (форматы там «мягкие»: record/array, разные имена ключей) и отдаёт
 * типизированные данные в двух режимах — `summary` (все стримы) и
 * `session` (один выбранный эфир). Пустая таблица/отсутствие Supabase —
 * понятное empty/error-состояние, страница не падает.
 */

export type ChatAnalyticsMode = 'summary' | 'session';

/** Строка `chat_stream_sessions` как её пишет бот. */
export interface ChatStreamSessionRow {
  id: number | string;
  channel: string;
  session_date: string;
  started_at: string;
  ended_at: string | null;
  total_messages: number;
  unique_chatters: number;
  first_chatter_username: string | null;
  caps_messages: number;
  questions_count: number;
  hourly_activity: unknown;
  meme_counts: unknown;
  timeline_buckets: unknown;
  mood_stats: unknown;
  top_words: unknown;
}

/** Строка `chat_viewer_stats`. */
export interface ChatViewerStatsRow {
  username: string;
  display_name: string | null;
  is_subscriber: boolean;
  is_moderator: boolean;
  total_messages: number;
  total_characters: number;
  streams_attended: number;
  current_streak: number;
  max_streak: number;
  first_chat_count: number;
  first_seen_at: string | null;
  last_stream_date: string | null;
}

export interface TimelineBucket {
  /** Метка отрезка, например «19:00» или ISO-время начала 5-минутки. */
  label: string;
  messages: number;
  uniqueChatters: number;
  topWord: string | null;
  topMeme: string | null;
}

export interface MoodStats {
  laugh: number;
  hype: number;
  questions: number;
  cute: number;
  pasta: number;
}

export interface WordCount {
  name: string;
  count: number;
}

export interface ChatSession {
  id: string;
  channel: string;
  sessionDate: string;
  startedAt: string;
  endedAt: string | null;
  totalMessages: number;
  uniqueChatters: number;
  firstChatterUsername: string | null;
  capsMessages: number;
  questionsCount: number;
  hourlyActivity: Record<string, number>;
  memeCounts: WordCount[];
  timelineBuckets: TimelineBucket[];
  moodStats: MoodStats;
  topWords: WordCount[];
}

export interface ChatViewer {
  username: string;
  displayName: string;
  isSubscriber: boolean;
  isModerator: boolean;
  totalMessages: number;
  totalCharacters: number;
  streamsAttended: number;
  currentStreak: number;
  maxStreak: number;
  firstChatCount: number;
  firstSeenAt: string | null;
  lastStreamDate: string | null;
}

/** Сводка выбранного режима: один эфир или все сессии сразу. */
export interface ChatAnalyticsSummary {
  sessionsCount: number;
  totalMessages: number;
  uniqueChatters: number;
  capsMessages: number;
  questionsCount: number;
  firstChatterUsername: string | null;
  memeCounts: WordCount[];
  topWords: WordCount[];
  moodStats: MoodStats;
  timelineBuckets: TimelineBucket[];
  hourlyActivity: Record<string, number>;
}

export interface UseChatAnalyticsResult {
  /** Все загруженные сессии, свежие сверху. */
  sessions: ChatSession[];
  /** Все загруженные зрители (порядок — как в ответе, топ строится в UI). */
  viewers: ChatViewer[];
  /** Сводка для текущего режима (все стримы или выбранный эфир). */
  summary: ChatAnalyticsSummary | null;
  selectedSession: ChatSession | null;
  mode: ChatAnalyticsMode;
  setMode: (mode: ChatAnalyticsMode) => void;
  selectedSessionId: string | null;
  setSelectedSessionId: (id: string | null) => void;
  loading: boolean;
  /** true, если Supabase настроен и запросы хотя бы дошли до него. */
  configured: boolean;
  /** true, если сессий нет (пустая таблица или Supabase недоступен). */
  empty: boolean;
  error: string | null;
}

const SESSION_SELECT =
  'id,channel,session_date,started_at,ended_at,total_messages,unique_chatters,first_chatter_username,caps_messages,questions_count,hourly_activity,meme_counts,timeline_buckets,mood_stats,top_words';
const VIEWER_SELECT =
  'username,display_name,is_subscriber,is_moderator,total_messages,total_characters,streams_attended,current_streak,max_streak,first_chat_count,first_seen_at,last_stream_date';
const MAX_SESSIONS = 365;
const MAX_VIEWERS = 500;

function toNonNegativeInt(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

function pickString(record: Record<string, unknown>, keys: string[]): string | null {
  const value = pick(record, keys);
  if (typeof value === 'string' && value.trim()) return value.trim();
  // Слово/мем могли приехать объектом вида { word: 'KEKW', count: 5 }.
  const nested = asRecord(value);
  if (nested) return pickString(nested, ['word', 'name', 'text', 'value', 'meme']);
  return null;
}

function pickCount(record: Record<string, unknown>, keys: string[]): number {
  return toNonNegativeInt(pick(record, keys));
}

/**
 * Приводит JSONB «счётчик по ключам» к отсортированном списку.
 * Поддерживает record (`{KEKW: 5}` / `{KEKW: {count: 5}}`), массив объектов
 * (`[{word:'KEKW', count:5}]`) и массив строк (считаем повторения).
 */
export function normalizeCountMap(value: unknown): WordCount[] {
  const counts = new Map<string, number>();

  const add = (name: unknown, rawCount: unknown) => {
    if (typeof name !== 'string' || !name.trim()) return;
    const count = rawCount === undefined ? 1 : toNonNegativeInt(rawCount);
    counts.set(name.trim(), (counts.get(name.trim()) ?? 0) + Math.max(1, count));
  };

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string') {
        add(item, 1);
      } else {
        const record = asRecord(item);
        if (!record) continue;
        const name = pickString(record, ['word', 'name', 'text', 'meme', 'label', 'key']);
        add(name, pick(record, ['count', 'value', 'n', 'frequency', 'occurrences']));
      }
    }
  } else {
    const record = asRecord(value);
    if (record) {
      for (const [name, rawCount] of Object.entries(record)) {
        const nested = asRecord(rawCount);
        add(name, nested ? pick(nested, ['count', 'value', 'n']) : rawCount);
      }
    }
  }

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
}

/** Нормализует `hourly_activity` (record по часам или массив) в record. */
export function normalizeHourlyActivity(value: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  for (const { name, count } of normalizeCountMap(value)) {
    result[name] = count;
  }
  return result;
}

const TIMELINE_LABEL_KEYS = [
  'time', 'bucket', 'bucket_start', 'bucketStart', 'start', 'label',
  'timestamp', 'datetime', 'date', 'at', 'interval', 'window',
];
const TIMELINE_MESSAGE_KEYS = [
  'messages', 'message_count', 'messageCount', 'count', 'total_messages',
  'totalMessages', 'total', 'msg_count', 'messages_count',
];
const TIMELINE_UNIQUE_KEYS = [
  'unique_chatters', 'uniqueChatters', 'unique_users', 'users', 'chatters',
  'unique', 'unique_viewers',
];

function parseTimelineEntry(
  record: Record<string, unknown>,
  fallbackLabel: string,
): TimelineBucket {
  return {
    label: pickString(record, TIMELINE_LABEL_KEYS) ?? fallbackLabel,
    messages: pickCount(record, TIMELINE_MESSAGE_KEYS),
    uniqueChatters: pickCount(record, TIMELINE_UNIQUE_KEYS),
    topWord: pickString(record, [
      'top_word', 'topWord', 'popular_word', 'hot_word', 'word',
      'most_frequent_word', 'topToken',
    ]),
    topMeme: pickString(record, ['top_meme', 'topMeme', 'popular_meme', 'meme', 'hot_meme']),
  };
}

/**
 * Нормализует `timeline_buckets`: массив объектов бота, массив чисел
 * или record по меткам времени. Порядок сохраняется как в данных.
 */
export function normalizeTimelineBuckets(value: unknown): TimelineBucket[] {
  if (Array.isArray(value)) {
    return value.map((item, index) => {
      if (typeof item === 'number') {
        return {
          label: String(index + 1),
          messages: toNonNegativeInt(item),
          uniqueChatters: 0,
          topWord: null,
          topMeme: null,
        };
      }
      const record = asRecord(item);
      return record
        ? parseTimelineEntry(record, String(index + 1))
        : { label: String(index + 1), messages: 0, uniqueChatters: 0, topWord: null, topMeme: null };
    });
  }

  const record = asRecord(value);
  if (!record) return [];

  return Object.entries(record)
    .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
    .map(([label, raw]) => {
      if (typeof raw === 'number') {
        return { label, messages: toNonNegativeInt(raw), uniqueChatters: 0, topWord: null, topMeme: null };
      }
      const entry = asRecord(raw);
      return entry
        ? parseTimelineEntry(entry, label)
        : { label, messages: 0, uniqueChatters: 0, topWord: null, topMeme: null };
    });
}

const emptyMood = (): MoodStats => ({ laugh: 0, hype: 0, questions: 0, cute: 0, pasta: 0 });

function moodKeyFor(rawName: string): keyof MoodStats | null {
  const name = rawName.toLowerCase();
  if (name.includes('laugh') || name.includes('смех') || name.includes('lol')) return 'laugh';
  if (name.includes('hype') || name.includes('хайп')) return 'hype';
  if (name.includes('question') || name.includes('вопрос')) return 'questions';
  if (name.includes('cute') || name.includes('милот') || name.includes('kawaii') || name.includes('milota')) return 'cute';
  if (name.includes('pasta') || name.includes('паст') || name.includes('copypasta')) return 'pasta';
  return null;
}

/** Нормализует `mood_stats` к пяти каноническим осям радара. */
export function normalizeMoodStats(value: unknown): MoodStats {
  const result = emptyMood();
  const apply = (rawName: unknown, rawValue: unknown) => {
    if (typeof rawName !== 'string') return;
    const key = moodKeyFor(rawName);
    if (!key) return;
    const nested = asRecord(rawValue);
    result[key] += nested
      ? pickCount(nested, ['count', 'value', 'n'])
      : toNonNegativeInt(rawValue);
  };

  if (Array.isArray(value)) {
    for (const item of value) {
      const record = asRecord(item);
      if (!record) continue;
      apply(
        pickString(record, ['name', 'category', 'mood', 'key', 'label']),
        pick(record, ['value', 'count', 'n']),
      );
    }
  } else {
    const record = asRecord(value);
    if (record) {
      for (const [name, raw] of Object.entries(record)) apply(name, raw);
    }
  }
  return result;
}

function normalizeSession(row: ChatStreamSessionRow): ChatSession {
  const startedAt = typeof row.started_at === 'string' ? row.started_at : '';
  const sessionDate =
    typeof row.session_date === 'string' && row.session_date
      ? row.session_date.slice(0, 10)
      : startedAt.slice(0, 10);

  return {
    id: String(row.id ?? sessionDate),
    channel: typeof row.channel === 'string' ? row.channel : '',
    sessionDate,
    startedAt,
    endedAt: typeof row.ended_at === 'string' ? row.ended_at : null,
    totalMessages: toNonNegativeInt(row.total_messages),
    uniqueChatters: toNonNegativeInt(row.unique_chatters),
    firstChatterUsername:
      typeof row.first_chatter_username === 'string' && row.first_chatter_username.trim()
        ? row.first_chatter_username.trim()
        : null,
    capsMessages: toNonNegativeInt(row.caps_messages),
    questionsCount: toNonNegativeInt(row.questions_count),
    hourlyActivity: normalizeHourlyActivity(row.hourly_activity),
    memeCounts: normalizeCountMap(row.meme_counts),
    timelineBuckets: normalizeTimelineBuckets(row.timeline_buckets),
    moodStats: normalizeMoodStats(row.mood_stats),
    topWords: normalizeCountMap(row.top_words),
  };
}

function normalizeViewer(row: ChatViewerStatsRow): ChatViewer {
  const username = typeof row.username === 'string' ? row.username : '';
  return {
    username,
    displayName:
      typeof row.display_name === 'string' && row.display_name.trim()
        ? row.display_name.trim()
        : username,
    isSubscriber: Boolean(row.is_subscriber),
    isModerator: Boolean(row.is_moderator),
    totalMessages: toNonNegativeInt(row.total_messages),
    totalCharacters: toNonNegativeInt(row.total_characters),
    streamsAttended: toNonNegativeInt(row.streams_attended),
    currentStreak: toNonNegativeInt(row.current_streak),
    maxStreak: toNonNegativeInt(row.max_streak),
    firstChatCount: toNonNegativeInt(row.first_chat_count),
    firstSeenAt: typeof row.first_seen_at === 'string' ? row.first_seen_at : null,
    lastStreamDate: typeof row.last_stream_date === 'string' ? row.last_stream_date : null,
  };
}

/** Средняя длина сообщения зрителя в символах; 0 при пустой истории. */
export function averageMessageLength(viewer: ChatViewer): number {
  if (viewer.totalMessages <= 0) return 0;
  return Math.round((viewer.totalCharacters / viewer.totalMessages) * 10) / 10;
}

function mergeCountLists(lists: WordCount[][]): WordCount[] {
  const counts = new Map<string, number>();
  for (const list of lists) {
    for (const { name, count } of list) {
      counts.set(name, (counts.get(name) ?? 0) + count);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
}

function mergeHourly(sessions: ChatSession[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const session of sessions) {
    for (const [hour, count] of Object.entries(session.hourlyActivity)) {
      result[hour] = (result[hour] ?? 0) + count;
    }
  }
  return result;
}

/** Сливает таймлайны эфиров по метке отрезка (для сводки за все стримы). */
function mergeTimeline(sessions: ChatSession[]): TimelineBucket[] {
  const byLabel = new Map<string, TimelineBucket & { bestMessages: number }>();

  for (const session of sessions) {
    for (const bucket of session.timelineBuckets) {
      const existing = byLabel.get(bucket.label);
      if (!existing) {
        byLabel.set(bucket.label, { ...bucket, bestMessages: bucket.messages });
        continue;
      }
      existing.messages += bucket.messages;
      existing.uniqueChatters += bucket.uniqueChatters;
      // Популярное слово/мем отрезка берём из самого живого эфира.
      if (bucket.messages > existing.bestMessages) {
        existing.bestMessages = bucket.messages;
        existing.topWord = bucket.topWord ?? existing.topWord;
        existing.topMeme = bucket.topMeme ?? existing.topMeme;
      }
    }
  }

  return [...byLabel.values()].map(({ bestMessages: _ignored, ...bucket }) => bucket);
}

function latestSession(sessions: ChatSession[]): ChatSession | null {
  if (sessions.length === 0) return null;
  return [...sessions].sort((left, right) =>
    (right.startedAt || right.sessionDate).localeCompare(left.startedAt || left.sessionDate),
  )[0];
}

/**
 * Сворачивает сессии в сводку режима.
 * `totalViewers` (число строк в `chat_viewer_stats`) нужен только для
 * сводки за все стримы: уникальный чаттер по всем эфирам — это зрители
 * из таблицы, а не сумма `unique_chatters` по эфирам (один и тот же
 * человек считается в каждом эфире). Для одного эфира не передавайте его.
 */
export function buildChatSummary(
  sessions: ChatSession[],
  totalViewers?: number,
): ChatAnalyticsSummary {
  const mood = emptyMood();
  for (const session of sessions) {
    mood.laugh += session.moodStats.laugh;
    mood.hype += session.moodStats.hype;
    mood.questions += session.moodStats.questions;
    mood.cute += session.moodStats.cute;
    mood.pasta += session.moodStats.pasta;
  }

  const summedUnique = sessions.reduce((sum, session) => sum + session.uniqueChatters, 0);

  return {
    sessionsCount: sessions.length,
    totalMessages: sessions.reduce((sum, session) => sum + session.totalMessages, 0),
    uniqueChatters:
      totalViewers !== undefined && totalViewers > 0 ? totalViewers : summedUnique,
    capsMessages: sessions.reduce((sum, session) => sum + session.capsMessages, 0),
    questionsCount: sessions.reduce((sum, session) => sum + session.questionsCount, 0),
    // «Первонах» сводки — первый чаттер последнего эфира.
    firstChatterUsername: latestSession(sessions)?.firstChatterUsername ?? null,
    memeCounts: mergeCountLists(sessions.map((session) => session.memeCounts)),
    topWords: mergeCountLists(sessions.map((session) => session.topWords)),
    moodStats: mood,
    timelineBuckets: mergeTimeline(sessions),
    hourlyActivity: mergeHourly(sessions),
  };
}

/**
 * Загружает сессии и зрителей чата из Supabase для канала и отдаёт
 * сводку в выбранном режиме. Ошибка одного запроса не роняет второй:
 * что успело загрузиться — показывается, остальное помечается `error`.
 */
export function useChatAnalytics(channel: string): UseChatAnalyticsResult {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [viewers, setViewers] = useState<ChatViewer[]>([]);
  const [loading, setLoading] = useState(Boolean(channel));
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<ChatAnalyticsMode>('summary');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!channel) {
      setSessions([]);
      setViewers([]);
      setLoading(false);
      setConfigured(false);
      setError(null);
      return;
    }

    if (!supabase) {
      setSessions([]);
      setViewers([]);
      setLoading(false);
      setConfigured(false);
      setError(
        'Supabase не настроен (нет VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) — статистика чата недоступна',
      );
      return;
    }

    const client = supabase;
    let active = true;

    setLoading(true);
    setConfigured(true);
    setError(null);

    void (async () => {
      const [sessionsResult, viewersResult] = await Promise.all([
        client
          .from('chat_stream_sessions')
          .select(SESSION_SELECT)
          .eq('channel', channel)
          .order('session_date', { ascending: false, nullsFirst: false })
          .order('started_at', { ascending: false, nullsFirst: false })
          .limit(MAX_SESSIONS),
        client
          .from('chat_viewer_stats')
          .select(VIEWER_SELECT)
          .order('total_messages', { ascending: false })
          .limit(MAX_VIEWERS),
      ]);

      if (!active) return;

      const errors: string[] = [];

      if (sessionsResult.error) {
        console.info('[chat-analytics] Сессии чата недоступны:', sessionsResult.error);
        errors.push(describeSupabaseError(sessionsResult.error));
        setSessions([]);
      } else {
        const rows = (sessionsResult.data ?? []) as unknown as ChatStreamSessionRow[];
        setSessions(rows.map(normalizeSession));
      }

      if (viewersResult.error) {
        console.info('[chat-analytics] Зрители чата недоступны:', viewersResult.error);
        errors.push(describeSupabaseError(viewersResult.error));
        setViewers([]);
      } else {
        const rows = (viewersResult.data ?? []) as unknown as ChatViewerStatsRow[];
        setViewers(rows.map(normalizeViewer));
      }

      if (errors.length > 0) setError(errors[0]);
      setLoading(false);
    })().catch((fetchError: unknown) => {
      if (!active) return;
      const message =
        fetchError instanceof Error ? fetchError.message : 'неизвестная ошибка';
      console.info('[chat-analytics] Статистика чата недоступна:', message);
      setSessions([]);
      setViewers([]);
      setError(message);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [channel]);

  // Автовыбор: свежий эфир по умолчанию, как только сессии подгрузились.
  useEffect(() => {
    if (sessions.length === 0) return;
    setSelectedSessionId((current) =>
      current && sessions.some((session) => session.id === current)
        ? current
        : sessions[0].id,
    );
  }, [sessions]);

  const selectedSession = useMemo(() => {
    if (sessions.length === 0) return null;
    return (
      sessions.find((session) => session.id === selectedSessionId) ?? sessions[0]
    );
  }, [sessions, selectedSessionId]);

  const summary = useMemo<ChatAnalyticsSummary | null>(() => {
    if (sessions.length === 0) return null;
    if (mode === 'session') {
      return selectedSession ? buildChatSummary([selectedSession]) : null;
    }
    return buildChatSummary(sessions, viewers.length > 0 ? viewers.length : undefined);
  }, [mode, selectedSession, sessions, viewers.length]);

  return {
    sessions,
    viewers,
    summary,
    selectedSession,
    mode,
    setMode,
    selectedSessionId: selectedSession?.id ?? selectedSessionId,
    setSelectedSessionId,
    loading,
    configured,
    empty: !loading && sessions.length === 0,
    error,
  };
}
