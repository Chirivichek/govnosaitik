import { Check, Copy, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';

export function AboutSection() {
  const { about } = useSiteContent().config;
  const [copiedHashtag, setCopiedHashtag] = useState<string | null>(null);
  const { copied, copy } = useCopyToClipboard();

  const copyHashtag = async (hashtag: string) => {
    await copy(hashtag);
    setCopiedHashtag(hashtag);
    window.setTimeout(() => setCopiedHashtag(null), 2000);
  };

  return (
    <section id="about" className="scroll-mt-28 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Лор и досье" title="Обо мне" accent="&" />

        <div className="grid gap-10 lg:grid-cols-5">
          {/* Левая колонка: текст лора и фактов */}
          <div className="space-y-8 lg:col-span-2">
            {about.lore.map((paragraph, index) => (
              <p key={index} className="leading-relaxed text-mist">
                {paragraph}
              </p>
            ))}

            <div className="rounded-2xl border border-neon-cyan/20 bg-neon-cyan/[0.05] p-5 backdrop-blur">
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-neon-cyan">
                <Sparkles className="h-4 w-4" />
                Интересные факты
              </h3>
              <ul className="space-y-2.5">
                {about.facts.map((fact) => (
                  <li key={fact} className="flex items-start gap-2 text-sm text-ink">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-neon-violet" />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Правая колонка: карточка «Досье персонажа» */}
          <GlassCard className="lg:col-span-3">
            <h3 className="mb-6 text-xl font-bold text-white">Досье персонажа</h3>

            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs tracking-wider text-mist uppercase">Дебют</dt>
                <dd className="font-semibold text-ink">{about.traits.debutDate}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wider text-mist uppercase">День рождения</dt>
                <dd className="font-semibold text-ink">{about.traits.birthday}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wider text-mist uppercase">Рост</dt>
                <dd className="font-semibold text-ink">{about.traits.height}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wider text-mist uppercase">Фандом-имя</dt>
                <dd className="font-semibold text-ink">{about.traits.fanName}</dd>
              </div>
            </dl>

            <div className="mt-6">
              <h4 className="mb-3 text-xs tracking-wider text-mist uppercase">Любимые игры</h4>
              <div className="flex flex-wrap gap-2">
                {about.traits.favoriteGames.map((game) => (
                  <span
                    key={game}
                    className="rounded-full border border-neon-violet/40 bg-neon-violet/10 px-3 py-1 text-sm text-neon-fuchsia"
                  >
                    {game}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h4 className="mb-3 text-xs tracking-wider text-mist uppercase">Хештеги для артов и клипов</h4>
              <div className="flex flex-wrap gap-2">
                {about.traits.hashtags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => copyHashtag(tag)}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-ink backdrop-blur transition-all hover:border-neon-cyan/60 hover:text-neon-cyan"
                  >
                    {tag}
                    {copiedHashtag === tag ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4 text-mist transition-colors group-hover:text-neon-cyan" />
                    )}
                  </button>
                ))}
              </div>
              {copied && (
                <p className="mt-3 text-sm font-medium text-emerald-400">Скопировано!</p>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
