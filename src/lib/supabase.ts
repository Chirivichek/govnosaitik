import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const supabaseUrl = rawUrl?.trim() ?? '';
const supabaseAnonKey = rawAnonKey?.trim() ?? '';

/**
 * true, если в .env заданы реальные значения (а не шаблонные заглушки).
 * Пока false — сайт работает на дефолтных данных из vtuberConfig.ts,
 * а /admin показывает инструкцию по настройке.
 */
export const isSupabaseConfigured =
  supabaseUrl.length > 0 &&
  supabaseAnonKey.length > 0 &&
  !supabaseUrl.includes('YOUR_PROJECT') &&
  !supabaseAnonKey.includes('YOUR_ANON_KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/** Понятное сообщение об ошибке Supabase (включая RLS-запреты). */
export function describeSupabaseError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Неизвестная ошибка. Попробуйте ещё раз.';
  }

  const err = error as {
    message?: string;
    code?: string;
    status?: number;
    statusCode?: number;
  };
  const message = err.message ?? '';
  const lower = message.toLowerCase();

  if (
    err.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    err.status === 403 ||
    err.statusCode === 403
  ) {
    return 'Нет прав доступа. Войдите под аккаунтом администратора, чей email добавлен в RLS-политики Supabase.';
  }

  if (lower.includes('bucket not found')) {
    return 'Бакет artworks не найден. Создайте публичный бакет artworks в Supabase Storage и выполните политики из frontend/supabase/site_content.sql.';
  }

  if (lower.includes('payload too large') || lower.includes('maximum allowed size')) {
    return 'Файл слишком большой для Supabase Storage. Уменьшите изображение и попробуйте снова.';
  }

  if (lower.includes('mime type') || lower.includes('invalid mime')) {
    return 'Этот тип файла не разрешён в Storage. Загрузите PNG, JPG, WebP, GIF или AVIF.';
  }

  return message || 'Не удалось сохранить данные. Попробуйте ещё раз.';
}
