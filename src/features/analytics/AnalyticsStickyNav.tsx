import { useEffect, useState } from 'react';

export interface AnalyticsNavItem {
  /** id существующей секции на странице. */
  id: string;
  label: string;
}

interface AnalyticsStickyNavProps {
  items: AnalyticsNavItem[];
  /** Подпись для доступности; по умолчанию навигация по аналитике. */
  ariaLabel?: string;
}

/**
 * Компактный липкий навигатор по якорям страницы /analytics.
 * Клик ведёт на секцию с плавной прокруткой (CSS `scroll-behavior: smooth`
 * + `scroll-padding-top` в index.css), активный пункт подсвечивается
 * по IntersectionObserver при скролле.
 */
export function AnalyticsStickyNav({
  items,
  ariaLabel = 'Навигация по аналитике',
}: AnalyticsStickyNavProps) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '');

  useEffect(() => {
    if (items.length === 0) return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    setActiveId((current) =>
      elements.some((element) => element.id === current) ? current : elements[0].id,
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      // Активная секция — та, что пересекает верхнюю треть вьюпорта
      // (под липким навбаром высотой 64px + этот навигатор).
      { rootMargin: '-25% 0px -65% 0px', threshold: 0 },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className="sticky top-16 z-30 -mx-4 border-b border-white/[0.06] bg-void-950/80 px-4 py-2.5 backdrop-blur-xl"
    >
      <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => setActiveId(item.id)}
              className={[
                'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet/70',
                isActive
                  ? 'border-neon-violet/50 bg-neon-violet/20 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.9)]'
                  : 'border-transparent text-mist hover:border-white/15 hover:bg-white/[0.04] hover:text-white',
              ].join(' ')}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
