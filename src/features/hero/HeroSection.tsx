import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Radio, Twitch } from 'lucide-react';
import { HeroCharacterMedia } from '../../components/HeroCharacterMedia';
import { NextStreamCountdown } from '../../components/NextStreamCountdown';
import { useSiteContent } from '../../context/SiteContentContext';
import { useTwitchLive } from '../../hooks/useTwitchLive';

/**
 * Главный экран: свободная асимметричная композиция в стиле витуберских
 * сайтов — без «табличной» карточки вокруг арта.
 *
 * - Секция `min-h-[82vh]`, текст слева всегда выше по слою (`z-10`),
 *   чтобы кнопки и таймер оставались кликабельными.
 * - Персонаж справа: на десктопе `absolute bottom-0 right-0`, без
 *   бордера и фона, может слегка выходить за край; на мобильных —
 *   аккуратной колонкой под текстом, прозрачным силуэтом поверх свечения.
 * - Медиа — `HeroCharacterMedia`: PNG/WebP/GIF/JPG или зацикленное
 *   WebM/MP4 по расширению `profile.artImage`.
 * - Эффекты: CSS-«дыхание» (±9px, 6s), пульсирующее неоновое свечение
 *   (усилено в LIVE), размытые пятна и светлячки, лёгкий параллакс за
 *   курсором на десктопе (отключается при `prefers-reduced-motion`).
 */

const FIREFLY_COLORS = ['#8b5cf6', '#22d3ee', '#e879f9'] as const;

/** Детерминированные светлячки фона (не пересоздаются между рендерами). */
const FIREFLIES = Array.from({ length: 16 }, (_, index) => {
  const size = 3 + (index % 3) * 2;
  return {
    id: index,
    style: {
      left: `${(index * 61 + 7) % 100}%`,
      top: `${(index * 37 + 9) % 88}%`,
      width: size,
      height: size,
      backgroundColor: FIREFLY_COLORS[index % FIREFLY_COLORS.length],
      boxShadow: `0 0 ${8 + size * 2}px ${FIREFLY_COLORS[index % FIREFLY_COLORS.length]}`,
      '--drift-x': `${((index * 29) % 41) - 20}px`,
      '--drift-y': `${-14 - ((index * 17) % 26)}px`,
      '--duration': `${5 + (index % 5)}s`,
      '--delay': `${-(index * 1.3)}s`,
    } as CSSProperties,
  };
});

export function HeroSection() {
  const { profile, socials } = useSiteContent().config;
  const { isLive } = useTwitchLive();
  const twitch = socials.find((s) => s.id === 'twitch');

  const characterRef = useRef<HTMLDivElement>(null);

  // Лёгкий параллакс за мышкой: только десктоп (pointer:fine + >=1024px)
  // и только при включённых анимациях у пользователя.
  useEffect(() => {
    const element = characterRef.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let frameId = 0;
    let targetX = 0;
    let targetY = 0;

    const apply = () => {
      frameId = 0;
      element.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    };

    const onMouseMove = (event: MouseEvent) => {
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        if (element.style.transform) element.style.transform = '';
        return;
      }
      const nx = (event.clientX / window.innerWidth - 0.5) * 2; // -1..1
      const ny = (event.clientY / window.innerHeight - 0.5) * 2;
      targetX = Math.round(nx * 10);
      targetY = Math.round(ny * 7);
      if (!frameId) frameId = window.requestAnimationFrame(apply);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      if (frameId) window.cancelAnimationFrame(frameId);
      element.style.transform = '';
    };
  }, []);

  return (
    <section className="relative flex min-h-[82vh] flex-col justify-center overflow-x-clip">
      {/* Атмосферный фон: размытые неоновые пятна */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-neon-violet/20 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-neon-cyan/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 h-96 w-96 rounded-full bg-neon-fuchsia/[0.12] blur-[120px]"
      />
      {/* Светлячки на чистом CSS */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {FIREFLIES.map((firefly) => (
          <span key={firefly.id} className="hero-firefly" style={firefly.style} />
        ))}
      </div>

      {/* Персонаж: на десктопе — свободно справа у нижнего края без рамки,
          на мобильных — колонкой под текстом */}
      <div
        ref={characterRef}
        className="pointer-events-none relative z-0 mx-auto mt-6 aspect-[5/4] w-full max-w-md px-4 [transition:transform_0.35s_ease-out] lg:absolute lg:right-40 lg:bottom-30 lg:mt-0 lg:-mr-10 lg:h-[92%] lg:aspect-auto lg:w-[52%] lg:max-w-[760px] lg:px-0"
      >

        <div className="hero-character-breathe relative h-full w-full">
          <HeroCharacterMedia
            src={profile.artImage}
            alt={`${profile.nickname} — арт`}
            fallbackTitle={profile.avatarPlaceholder}
            fallbackSubtitle={profile.artPlaceholder}
            className={isLive ? 'hero-character-glow-live' : 'hero-character-glow'}
          />
          {isLive && (
            <span className="live-badge absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1 text-[10px] font-bold tracking-[0.22em] text-white shadow-[0_0_26px_-4px_rgba(244,63,94,1)] lg:top-10 lg:left-10">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Текст и действия — всегда выше арта по слою */}
      <div className="relative z-10 order-first mx-auto w-full max-w-6xl px-4 pt-32 pb-10 sm:pt-36 lg:pt-40 lg:pb-16">
        <div className="flex max-w-xl flex-col items-start gap-6 lg:max-w-[540px]">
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
      </div>
    </section>
  );
}
