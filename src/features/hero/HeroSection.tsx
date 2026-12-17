import { Link } from 'react-router-dom';
import { ArrowRight, Radio, Twitch } from 'lucide-react';
import { NextStreamCountdown } from '../../components/NextStreamCountdown';
import { useSiteContent } from '../../context/SiteContentContext';
import { useTwitchLive } from '../../hooks/useTwitchLive';

export function HeroSection() {
  const { profile, socials } = useSiteContent().config;
  const { isLive } = useTwitchLive();
  const twitch = socials.find((s) => s.id === 'twitch');

  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-36 lg:pt-44 lg:pb-28">
      {/* Фоновое свечение */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-neon-violet/20 blur-[140px]" />
      <div className="pointer-events-none absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-neon-cyan/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 lg:grid-cols-2 lg:gap-8">
        {/* Текст и действия */}
        <div className="flex flex-col items-start gap-6">
          <span className="rounded-full border border-neon-violet/40 bg-neon-violet/10 px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-neon-fuchsia uppercase backdrop-blur">
            Виртуальный ликующий хаос
          </span>

          <h1 className="text-5xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
            {profile.nickname}
          </h1>
          <p className="text-2xl font-semibold text-neon-cyan sm:text-3xl">{profile.name}</p>

          <p className="max-w-xl text-lg leading-relaxed text-mist">{profile.slogan}</p>
          <p className="max-w-xl text-base leading-relaxed text-mist">{profile.greeting}</p>

          {(twitch || isLive) && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {isLive && (
                <Link
                  to="/stream"
                  className="live-badge inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-neon-fuchsia px-6 py-3 font-semibold text-white shadow-[0_0_36px_-8px_rgba(244,63,94,0.9)] transition-transform hover:scale-105"
                >
                  <Radio className="h-5 w-5" />
                  Стрим уже идёт — Смотреть
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              {twitch && (
                <a
                  href={twitch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-neon-violet px-6 py-3 font-semibold text-white shadow-[0_0_32px_-6px_rgba(139,92,246,0.8)] transition-transform hover:scale-105"
                >
                  <Twitch className="h-5 w-5" />
                  Смотреть на Twitch
                </a>
              )}
            </div>
          )}

          {/* Живой обратный отсчёт до ближайшего эфира (или LIVE-плашка) */}
          <div className="mt-1 w-full max-w-md">
            <NextStreamCountdown />
          </div>
        </div>

        {/* Арт персонажа / placeholder */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div
            className={[
              'absolute -inset-8 rounded-[3rem] blur-2xl transition-colors duration-700',
              isLive
                ? 'bg-gradient-to-br from-rose-500/45 via-neon-fuchsia/20 to-neon-cyan/20'
                : 'bg-gradient-to-br from-neon-violet/30 via-transparent to-neon-cyan/20',
            ].join(' ')}
          />
          <div
            className={[
              'relative aspect-[16/9] animate-float rounded-3xl border bg-gradient-to-br from-neon-violet/30 via-void-800 to-neon-cyan/25 p-6 backdrop-blur-xl transition-colors duration-700 sm:rounded-[2rem]',
              isLive
                ? 'border-rose-400/70 shadow-[0_0_90px_-16px_rgba(244,63,94,0.9)]'
                : 'border-neon-violet/30 shadow-[0_0_80px_-20px_rgba(139,92,246,0.7)]',
            ].join(' ')}
          >
            {isLive && (
              <>
                <div
                  aria-hidden="true"
                  className="live-ring pointer-events-none absolute -inset-2 rounded-[inherit] border-2 border-rose-400/80"
                />
                <span className="absolute -top-3 left-5 z-10 inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1 text-[10px] font-bold tracking-[0.22em] text-white shadow-[0_0_26px_-4px_rgba(244,63,94,1)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  LIVE
                </span>
              </>
            )}

            {profile.artImage ? (
              <img
                src={profile.artImage}
                alt={`${profile.nickname} — арт`}
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-center">
                <p className="text-2xl font-bold text-white sm:text-3xl">{profile.avatarPlaceholder}</p>
                <p className="text-sm text-mist">{profile.artPlaceholder}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
