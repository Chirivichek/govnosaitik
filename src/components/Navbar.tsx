import { useState } from 'react';
import { Menu, Twitch, X } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

const navLinks = [
  { href: '#about', label: 'Обо мне' },
  { href: '#schedule', label: 'Расписание' },
  { href: '#contacts', label: 'Связаться' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { profile } = useSiteContent().config;

  return (
    <header className="sticky top-0 z-50 border-b border-neon-violet/20 bg-void-900/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        {/* Логотип */}
        <a href="#top" className="flex shrink-0 items-center gap-3">
          <span className="rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan p-2 shadow-[0_0_24px_-4px_rgba(139,92,246,0.8)]">
            <Twitch className="h-5 w-5 text-white" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-bold text-white">{profile.nickname}</span>
            <span className="text-xs text-mist">{profile.name}</span>
          </span>
        </a>

        {/* Панель навигации */}
        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-mist transition-colors hover:text-neon-cyan"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {/* Статус стрима */}
          <span className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 sm:inline-flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            OFFLINE • Скоро стрим
            {/* TODO(Этап 2): подключить реальный статус через /api/socials/live */}
          </span>

          {/* Бургер для мобильных */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Меню"
            className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-ink md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Мобильное меню */}
      {open && (
        <nav className="border-t border-neon-violet/20 bg-void-900/95 px-4 py-4 backdrop-blur-xl md:hidden">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 font-medium text-mist hover:bg-white/5 hover:text-neon-cyan"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
