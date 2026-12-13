import { useMemo, type CSSProperties } from 'react';
import { ArrowUpRight, Share2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  useYouTubeStats,
  youtubeChannelRequestsFromSettings,
} from '../../hooks/useYouTubeStats';
import { socialIcons } from '../../lib/socialIcons';
import { SocialsStickyNav, type SocialsNavItem } from './SocialsStickyNav';
import { YouTubeStatsSection } from './YouTubeStatsSection';

/** Достаёт ник/тег из URL платформы, чтобы не хранить его отдельным полем. */
function getSocialHandle(url: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];

    if (!lastSegment) {
      return parsed.hostname.replace(/^www\./, '');
    }

    return lastSegment.startsWith('@') ? lastSegment : `@${lastSegment}`;
  } catch {
    return '—';
  }
}

export function SocialsPage() {
  const { socials, youtube } = useSiteContent().config;

  // Логика (хук) отделена от визуала: страница только прокидывает данные
  // в презентационную YouTubeStatsSection.
  const youtubeRequests = useMemo(
    () => youtubeChannelRequestsFromSettings(youtube),
    [youtube],
  );
  const youtubeStats = useYouTubeStats(youtubeRequests);
  const hasYoutubeAnalytics = youtubeRequests.length > 0;

  const navItems = useMemo<SocialsNavItem[]>(() => {
    const items: SocialsNavItem[] = [{ id: 'socials-overview', label: 'Общее' }];
    for (const social of socials) {
      const isYoutube = social.id === 'youtube' || social.icon === 'youtube';
      items.push({
        id: isYoutube && hasYoutubeAnalytics ? 'social-youtube-stats' : `social-${social.id}`,
        label: social.name,
      });
    }
    if (hasYoutubeAnalytics && !socials.some((s) => s.id === 'youtube' || s.icon === 'youtube')) {
      items.push({ id: 'social-youtube-stats', label: 'YouTube-аналитика' });
    }
    return items;
  }, [socials, hasYoutubeAnalytics]);

  return (
    <section className="pt-16 pb-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow="Платформы" title="Соцсети" accent="и контент" />

        <SocialsStickyNav items={navItems} />

        <div id="socials-overview" className="scroll-mt-36 pt-10">
        {socials.length === 0 ? (
          <GlassCard className="text-center">
            <Share2 className="mx-auto h-10 w-10 text-neon-violet" />
            <h2 className="mt-4 text-xl font-bold text-white">Ссылки ещё не добавлены</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
              Добавьте платформы в админ-панели — плитки появятся на этой странице.
            </p>
          </GlassCard>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {socials.map((social) => {
              const Icon = socialIcons[social.icon] ?? socialIcons.globe;

              return (
                <GlassCard
                  key={social.id}
                  id={`social-${social.id}`}
                  className="social-tile group flex h-full flex-col scroll-mt-36"
                  style={{ '--social-color': social.color } as CSSProperties}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                      style={{
                        color: social.color,
                        borderColor: `${social.color}55`,
                        backgroundColor: `${social.color}14`,
                      }}
                    >
                      <Icon className="h-7 w-7" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-mist">
                      {social.name}
                    </span>
                  </div>

                  <h2 className="mt-5 text-2xl font-bold text-white">{social.name}</h2>
                  <p className="mt-1 text-sm font-medium text-neon-cyan">
                    {getSocialHandle(social.url)}
                  </p>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-mist">
                    {social.description || 'Описание контента скоро появится.'}
                  </p>

                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: social.color,
                      borderColor: `${social.color}66`,
                      backgroundColor: `${social.color}12`,
                    }}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all duration-300 hover:scale-[1.01] hover:brightness-125"
                  >
                    Перейти на {social.name}
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </GlassCard>
              );
            })}
          </div>
        )}
        </div>

        {hasYoutubeAnalytics ? (
          <YouTubeStatsSection
            id="social-youtube-stats"
            data={youtubeStats.data}
            loading={youtubeStats.loading}
            configured={youtubeStats.configured}
            error={youtubeStats.error}
          />
        ) : null}
      </div>
    </section>
  );
}
