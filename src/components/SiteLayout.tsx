import { Link, Outlet } from 'react-router-dom';
import { Settings2 } from 'lucide-react';
import { LiveAlertBanner } from './LiveAlertBanner';
import { Navbar } from './Navbar';
import { SnowOverlay } from './SnowOverlay';

/** Общий макет публичных страниц: верхний навбар + контент маршрута. */
export function SiteLayout() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Снег — только на публичных страницах: этот макет не используется в /admin. */}
      <SnowOverlay />
      <Navbar />
      <LiveAlertBanner />
      <main>
        <Outlet />
      </main>

      {/* Быстрый вход в админку без ручного ввода /admin в адресную строку. */}
      <Link
        to="/admin"
        aria-label="Открыть админ-панель"
        title="Админ-панель"
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full border border-white/10 bg-void-950/85 px-3.5 py-2.5 text-xs font-semibold text-mist shadow-[0_0_24px_-10px_rgba(139,92,246,0.9)] backdrop-blur-xl transition-all hover:scale-105 hover:border-neon-violet/60 hover:text-white focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void-950 focus-visible:outline-none"
      >
        <Settings2 className="h-4 w-4" />
        Админ
      </Link>
    </div>
  );
}
