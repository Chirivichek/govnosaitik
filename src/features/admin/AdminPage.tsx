import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { GlassCard } from '../../components/GlassCard';
import { useSiteContent } from '../../context/SiteContentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { inputClass, labelClass } from './formStyles';
import { AdminEditor } from './AdminEditor';

/** Переводим типовые ошибки Supabase Auth в понятный русский текст. */
function describeAuthError(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Неверный email или пароль. Проверьте данные и попробуйте снова.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email не подтверждён. Подтвердите адрес или создайте пользователя с включённым Auto Confirm в Supabase.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Слишком много попыток входа. Подождите немного и попробуйте снова.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Не удалось связаться с сервером. Проверьте интернет-соединение и повторите попытку.';
  }

  return message;
}

export function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { loading: contentLoading } = useSiteContent();

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(describeAuthError(error.message));
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setAuthError(null);
    setSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setAuthError(describeAuthError(error.message));
      } else {
        setPassword('');
      }
    } catch {
      setAuthError('Не удалось связаться с сервером. Проверьте интернет-соединение и повторите попытку.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <header className="border-b border-neon-violet/20 bg-void-900/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-mist transition-colors hover:text-neon-cyan"
          >
            <ArrowLeft className="h-4 w-4" />
            На сайт
          </Link>

          {session && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-mist sm:block">{session.user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-rose-400/50 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Выйти
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        {!isSupabaseConfigured ? (
          <GlassCard className="mx-auto max-w-2xl">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-6 w-6 text-amber-300" />
              <h1 className="text-2xl font-bold text-white">Supabase ещё не настроен</h1>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-mist">
              Чтобы включить динамический контент и админ-панель:
            </p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-mist">
              <li>Создайте проект на supabase.com.</li>
              <li>Скопируйте Project URL и anon/public key (Project Settings → API).</li>
              <li>
                Пропишите их в{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">
                  frontend/.env
                </code>{' '}
                вместо заглушек.
              </li>
              <li>
                Выполните SQL из{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">
                  frontend/supabase/site_content.sql
                </code>{' '}
                в SQL Editor.
              </li>
              <li>Создайте администратора в Authentication → Users.</li>
              <li>Перезапустите dev-сервер.</li>
            </ol>
          </GlassCard>
        ) : authLoading || contentLoading ? (
          <p className="text-center text-mist">Загрузка…</p>
        ) : !session ? (
          <GlassCard className="mx-auto max-w-md">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-violet/20 text-neon-fuchsia">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-bold text-white">Админ-панель</h1>
              <p className="mt-3 text-sm leading-relaxed text-mist">
                Войдите под аккаунтом администратора, чтобы редактировать контент сайта.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4 text-left">
              <label className="block">
                <span className={labelClass}>Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>Пароль</span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </label>

              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="leading-relaxed">{authError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-neon-violet px-5 py-3 font-semibold text-white shadow-[0_0_28px_-8px_rgba(139,92,246,0.8)] transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <LogIn className="h-5 w-5" />
                )}
                {submitting ? 'Вход…' : 'Войти'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs leading-relaxed text-mist/80">
              Аккаунт администратора создаётся вручную в Supabase: Authentication → Users →
              Add user.
            </p>
          </GlassCard>
        ) : (
          <AdminEditor />
        )}
      </main>
    </div>
  );
}
