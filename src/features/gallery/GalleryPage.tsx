import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';

export function GalleryPage() {
  const { gallery } = useSiteContent().config;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeItem = activeIndex !== null ? gallery[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      }
      if (event.key === 'ArrowLeft') {
        setActiveIndex((current) =>
          current === null ? null : (current - 1 + gallery.length) % gallery.length,
        );
      }
      if (event.key === 'ArrowRight') {
        setActiveIndex((current) =>
          current === null ? null : (current + 1) % gallery.length,
        );
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, gallery.length]);

  return (
    <section className="pt-16 pb-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Портфолио" title="Галерея" accent="артов" />

        {gallery.length === 0 ? (
          <GlassCard className="text-center">
            <ImageOff className="mx-auto h-10 w-10 text-neon-violet" />
            <h2 className="mt-4 text-xl font-bold text-white">Артов пока нет</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
              Загрузите первые работы в админ-панели — они появятся здесь автоматически.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((art, index) => (
              <GlassCard key={art.id} className="group flex h-full flex-col">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Открыть арт «${art.title}»`}
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/5 bg-void-900"
                >
                  {art.imageUrl ? (
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-mist">
                      <ImageOff className="h-8 w-8" />
                      <span className="text-sm">Изображение недоступно</span>
                    </div>
                  )}

                  <span className="absolute inset-0 flex items-center justify-center bg-void-950/55 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white">
                      <Maximize2 className="h-4 w-4" />
                      Открыть
                    </span>
                  </span>
                </button>

                <div className="mt-4 flex flex-1 flex-col">
                  <h2 className="text-lg font-bold text-white">{art.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-mist">
                    {art.description || 'Описание скоро появится.'}
                  </p>
                </div>
              </GlassCard>
            ))}
          </div>
        )}

        <p className="mt-8 text-center text-sm text-mist">
          Нажмите на арт, чтобы открыть его в полном размере.
        </p>
      </div>

      {activeItem && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-void-950/95 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`Просмотр арта: ${activeItem.title}`}
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Закрыть просмотр"
            className="absolute top-4 right-4 z-10 rounded-full border border-white/15 bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex((current) =>
                    current === null
                      ? null
                      : (current - 1 + gallery.length) % gallery.length,
                  );
                }}
                aria-label="Предыдущий арт"
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex((current) =>
                    current === null ? null : (current + 1) % gallery.length,
                  );
                }}
                aria-label="Следующий арт"
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="w-full max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            {activeItem.imageUrl ? (
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                className="mx-auto max-h-[75vh] w-auto max-w-full rounded-2xl object-contain shadow-[0_0_80px_-20px_rgba(139,92,246,0.8)]"
              />
            ) : (
              <div className="mx-auto flex aspect-video max-w-3xl items-center justify-center rounded-2xl border border-white/10 bg-void-900 text-mist">
                Изображение недоступно
              </div>
            )}

            <div className="mx-auto mt-5 max-w-2xl text-center">
              <h2 className="text-xl font-bold text-white sm:text-2xl">{activeItem.title}</h2>
              {activeItem.description && (
                <p className="mt-2 text-sm leading-relaxed text-mist">
                  {activeItem.description}
                </p>
              )}
              <p className="mt-3 text-xs tracking-wider text-mist/60 uppercase">
                {(activeIndex ?? 0) + 1} / {gallery.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
