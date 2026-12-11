import { useEffect, useState } from 'react';
import { ArrowUpRight, Gift, Heart } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import type { DonationPanel } from '../../data/vtuberConfig';

function DonationCard({ donation }: { donation: DonationPanel }) {
  const [imageFailed, setImageFailed] = useState(false);

  // Если администратор заменит баннер, пробуем загрузить новую картинку заново.
  useEffect(() => {
    setImageFailed(false);
  }, [donation.imageUrl]);

  const hasImage = Boolean(donation.imageUrl) && !imageFailed;
  const hasUrl = Boolean(donation.url);

  return (
    <a
      href={donation.url || '#'}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Перейти к поддержке: ${donation.title}`}
      aria-disabled={!hasUrl}
      onClick={(event) => {
        if (!hasUrl) event.preventDefault();
      }}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-fuchsia/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void-950"
    >
      <GlassCard className="flex h-full flex-col overflow-hidden">
        <div className="relative -mx-6 -mt-6 mb-5 aspect-video overflow-hidden border-b border-white/10 bg-void-900">
          {hasImage ? (
            <img
              src={donation.imageUrl}
              alt={donation.title}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_25%,rgba(139,92,246,0.32),transparent_65%)] px-6 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-neon-fuchsia/30 bg-neon-fuchsia/10 text-neon-fuchsia">
                <Gift className="h-8 w-8" />
              </span>
              <span className="text-sm font-medium text-mist">Баннер скоро появится</span>
            </div>
          )}

          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void-950/55 via-transparent to-transparent" />

          {donation.badge?.trim() ? (
            <span className="absolute top-4 left-4 rounded-full border border-white/20 bg-void-950/75 px-3 py-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
              {donation.badge}
            </span>
          ) : null}

          <span className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-void-950/70 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        <div className="flex flex-1 flex-col">
          <h2 className="text-xl font-bold leading-snug text-white transition-colors group-hover:text-neon-fuchsia">
            {donation.title || 'Поддержка проекта'}
          </h2>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-mist">
            {donation.description || 'Описание способа поддержки скоро появится.'}
          </p>

          <span className="mt-6 inline-flex items-center gap-2 border-t border-white/10 pt-4 text-sm font-semibold text-neon-cyan transition-colors group-hover:text-neon-fuchsia">
            Перейти к поддержке
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </GlassCard>
    </a>
  );
}

export function DonatePage() {
  const { donations } = useSiteContent().config;

  return (
    <section className="pt-16 pb-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Поддержка" title="Донаты" accent="и спасибо" />

        <GlassCard className="relative mb-12 overflow-hidden border-neon-fuchsia/20 bg-gradient-to-br from-neon-violet/15 via-white/[0.04] to-neon-cyan/10">
          <div className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full bg-neon-fuchsia/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-neon-fuchsia/30 bg-neon-fuchsia/10 text-neon-fuchsia">
              <Heart className="h-7 w-7" fill="currentColor" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Спасибо, что вы рядом!
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-mist sm:text-base">
                Каждый донат — это вклад в новые арты, оборудование, игры для эфиров и
                время, которое я могу посвящать любимому делу. Выбирайте удобную площадку
                ниже — и знайте, что ваша поддержка очень много значит.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-mist/80">
                Даже если просто остаётесь на стримах и делитесь теплом — это уже огромная
                поддержка. Спасибо! 💜
              </p>
            </div>
          </div>
        </GlassCard>

        {donations.length === 0 ? (
          <GlassCard className="text-center">
            <Gift className="mx-auto h-10 w-10 text-neon-violet" />
            <h2 className="mt-4 text-xl font-bold text-white">Донатные панели пока не добавлены</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
              Добавьте способы поддержки в админ-панели — они появятся на этой странице.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {donations.map((donation) => (
              <DonationCard key={donation.id} donation={donation} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
