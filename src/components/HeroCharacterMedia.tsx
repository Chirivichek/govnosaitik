import { useState } from 'react';

/**
 * Универсальный слот медиа персонажа на главном экране.
 *
 * По расширению URL из `profile.artImage` выбирается тег:
 * - `.webm` / `.mp4` → зацикленное беззвучное `<video>` (будущая
 *   анимированная модель или луп с альфа-каналом);
 * - всё остальное (`.png`, `.webp`, `.gif`, `.jpg`) → `<img>`
 *   с `object-contain object-bottom`.
 *
 * Если адрес пустой или файл не загрузился — плавный текстовый
 * фолбэк вместо битой картинки. Появление медиа анимируется
 * fade-in по событию загрузки.
 */

export interface HeroCharacterMediaProps {
  /** URL из конфига (`profile.artImage`): картинка, GIF или видео. */
  src: string;
  alt: string;
  /** Подписи фолбэка, когда медиа нет/не загрузилось. */
  fallbackTitle: string;
  fallbackSubtitle: string;
  className?: string;
}

/** Видео ли это по расширению (с учётом query/hash в URL). */
export function isVideoSource(src: string): boolean {
  const clean = src.split(/[?#]/)[0] ?? '';
  return /\.(webm|mp4)$/i.test(clean.trim());
}

export function HeroCharacterMedia({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle,
  className = '',
}: HeroCharacterMediaProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const hasSource = Boolean(src?.trim()) && failedSrc !== src;
  const isLoaded = loadedSrc === src;
  const fadeClass = isLoaded ? 'opacity-100' : 'opacity-0';
  const mediaClass = `h-full w-full transition-opacity duration-700 ${fadeClass} ${className}`;

  if (!hasSource) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon-violet/25 blur-3xl"
        />
        <span className="relative flex flex-col items-center gap-3 px-6 text-center">
          <span className="text-2xl font-bold text-white sm:text-3xl">{fallbackTitle}</span>
          <span className="max-w-xs text-sm text-mist">{fallbackSubtitle}</span>
        </span>
      </div>
    );
  }

  if (isVideoSource(src)) {
    return (
      <video
        key={src}
        src={src}
        className={`${mediaClass} object-contain object-bottom`}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label={alt}
        onCanPlay={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={alt}
      draggable={false}
      className={`${mediaClass} object-contain object-bottom`}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
    />
  );
}
