import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BarChart3, Heart, Menu, Twitch, X, type LucideIcon } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { useTwitchLive } from '../hooks/useTwitchLive';

interface NavItem {
  to: string;
  label: string;
  end: boolean;
  icon?: LucideIcon;
}

const navLinks: NavItem[] = [
  { to: '/', label: 'Главная', end: true },
  { to: '/gallery', label: 'Галерея', end: false },
  { to: '/socials', label: 'Соцсети', end: false },
  { to: '/donate', label: 'Донаты', end: false, icon: Heart },
  { to: '/stream', label: 'Стрим', end: false },
  { to: '/analytics', label: 'Аналитика', end: false, icon: BarChart3 },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { profile } = useSiteContent().config;
  const { isLive } = useTwitchLive();

  return (
    <header className="sticky top-0 z-50 border-b border-neon-violet/20 bg-void-900/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        {/* Логотип */}
        <Link to="/" className="flex shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
          <span className="rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan p-2 shadow-[0_0_24px_-4px_rgba(139,92,246,0.8)]">
            <Twitch className="h-5 w-5 text-white" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-bold text-white">{profile.nickname}</span>
            <span className="text-xs text-mist">{profile.name}</span>
          </span>
        </Link>

        {/* Панель навигации */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
          {navLinks.map((link) => {
            const Icon = link.icon;

            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  [
                    'inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-all xl:px-3.5 xl:text-sm',
                    isActive
                      ? 'bg-neon-violet/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]'
                      : 'text-mist hover:bg-white/[0.04] hover:text-neon-cyan',
                  ].join(' ')
                }
              >
                {Icon ? <Icon className="h-4 w-4" /> : null}
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {/* Статус стрима — ведёт на страницу эфира */}
          {isLive ? (
            <Link
              to="/stream"
              aria-label="Стрим идёт — перейти к эфиру"
              className="live-badge inline-flex items-center gap-1.5 rounded-full border border-rose-400/60 bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-rose-100 shadow-[0_0_28px_-8px_rgba(244,63,94,0.9)] transition-all hover:scale-105 hover:border-rose-300 hover:bg-rose-500/25 sm:gap-2 sm:px-3 sm:text-xs"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
              </span>
              LIVE
            </Link>
          ) : (
            <Link
              to="/stream"
              aria-label="Статус стрима"
              className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 lg:inline-flex"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              OFFLINE • Скоро стрим
            </Link>
          )}

          {/* Бургер для мобильных */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={open}
            className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-ink md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Мобильное меню */}
      {open && (
        <nav
          className="border-t border-neon-violet/20 bg-void-900/95 px-4 py-4 backdrop-blur-xl md:hidden"
          aria-label="Мобильная навигация"
        >
          {navLinks.map((link) => {
            const Icon = link.icon;

            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2 rounded-xl px-3 py-2.5 font-medium transition-colors',
                    isActive
                      ? 'bg-neon-violet/20 text-white'
                      : 'text-mist hover:bg-white/5 hover:text-neon-cyan',
                  ].join(' ')
                }
              >
                {Icon ? <Icon className="h-4 w-4" /> : null}
                {link.label}
              </NavLink>
            );
          })}
        </nav>
      )}
    </header>
  );
}
