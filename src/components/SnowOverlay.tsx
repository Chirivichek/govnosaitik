import { useEffect, useRef, useState } from 'react';

/**
 * Лёгкий атмосферный снег на `<canvas>` + `requestAnimationFrame`
 * (без сторонних библиотек): 60–90 мягких снежинок разного размера,
 * скорости и прозрачности с синусоидальным покачиванием.
 *
 * - Контейнер `fixed inset-0 z-40 pointer-events-none` — снег не мешает
 *   кликам, ссылкам и скроллу и остаётся под навбаром/модалками (z-50/z-100).
 * - Корректный масштаб под `devicePixelRatio` (Retina/HiDPI) и `resize`.
 * - При `prefers-reduced-motion: reduce` ничего не рендерится.
 * - При размонтировании отменяются `requestAnimationFrame` и все слушатели;
 *   цикл также ставится на паузу на скрытой вкладке.
 *
 * Подключён в `SiteLayout`, поэтому виден только на публичных страницах
 * и не появляется в `/admin` (тот маршрут — вне `SiteLayout`).
 */

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  /** Скорость падения, px/s. */
  fallSpeed: number;
  /** Амплитуда горизонтального покачивания, px. */
  swayAmplitude: number;
  /** Частота покачивания, радиан/с. */
  swayFrequency: number;
  phase: number;
  opacity: number;
}

const DEFAULT_FLAKE_COUNT = 75;
const MIN_RADIUS = 1;
const MAX_RADIUS = 3.5;
const MIN_OPACITY = 0.2;
const MAX_OPACITY = 0.75;

function randomBetween(min: number, max: number, random: () => number): number {
  return min + random() * (max - min);
}

/** Создаёт снежинки с равномерным распределением по начальному экрану. */
export function createSnowflakes(
  count: number,
  width: number,
  height: number,
  random: () => number = Math.random,
): Snowflake[] {
  return Array.from({ length: count }, () => {
    const radius = randomBetween(MIN_RADIUS, MAX_RADIUS, random);
    return {
      x: random() * Math.max(1, width),
      y: random() * Math.max(1, height),
      radius,
      // Крупные снежинки падают быстрее мелких.
      fallSpeed: randomBetween(22, 46, random) + radius * 11,
      swayAmplitude: randomBetween(10, 30, random),
      swayFrequency: randomBetween(0.5, 1.6, random),
      phase: random() * Math.PI * 2,
      opacity: randomBetween(MIN_OPACITY, MAX_OPACITY, random),
    };
  });
}

/**
 * Шаг одной снежинки за `dt` секунд: падение вниз, перенос сверху
 * при выходе за низ. Возвращает X для отрисовки с синусоидальным
 * покачиванием вокруг базовой позиции (с wrap по ширине экрана).
 */
export function stepSnowflake(
  flake: Snowflake,
  dtSeconds: number,
  width: number,
  height: number,
  nowSeconds: number,
  random: () => number = Math.random,
): number {
  flake.y += flake.fallSpeed * dtSeconds;
  if (flake.y - flake.radius > height) {
    flake.y = -flake.radius;
    flake.x = random() * Math.max(1, width);
  }

  const swayX = flake.x + Math.sin(nowSeconds * flake.swayFrequency + flake.phase) * flake.swayAmplitude;
  const safeWidth = Math.max(1, width);
  return ((swayX % safeWidth) + safeWidth) % safeWidth;
}

interface SnowOverlayProps {
  /** Количество снежинок (по умолчанию 75, в пределах 60–90). */
  flakeCount?: number;
}

export function SnowOverlay({ flakeCount = DEFAULT_FLAKE_COUNT }: SnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let animationFrameId = 0;
    let lastTimestamp: number | null = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      // Дальше рисуем в CSS-пикселях, канвас сам масштабирует под DPR.
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flakes.length === 0) {
        flakes = createSnowflakes(flakeCount, width, height);
      }
    };

    const draw = (timestamp: number) => {
      const nowSeconds = timestamp / 1000;
      const dt =
        lastTimestamp === null
          ? 0
          : Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;

      context.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        const drawX = stepSnowflake(flake, dt, width, height, nowSeconds);
        context.beginPath();
        context.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        context.fill();
      }

      animationFrameId = window.requestAnimationFrame(draw);
    };

    const stop = () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      lastTimestamp = null;
    };

    const start = () => {
      if (!animationFrameId) {
        animationFrameId = window.requestAnimationFrame(draw);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    resize();
    start();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [flakeCount, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
