import { MessageCircle, Send, Twitch, Twitter, Youtube } from 'lucide-react';
import { type SocialLink } from '../../data/vtuberConfig';
import { useSiteContent } from '../../context/SiteContentContext';

const socialIcons: Record<SocialLink['icon'], typeof Twitch> = {
  twitch: Twitch,
  youtube: Youtube,
  telegram: Send,
  discord: MessageCircle,
  x: Twitter,
};

export function HeroSection() {
  const { profile, socials } = useSiteContent().config;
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

          <div className="mt-2 flex flex-wrap items-center gap-4">
            <a
              href={twitch?.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-neon-violet px-6 py-3 font-semibold text-white shadow-[0_0_32px_-6px_rgba(139,92,246,0.8)] transition-transform hover:scale-105"
            >
              <Twitch className="h-5 w-5" />
              Смотреть на Twitch
            </a>
            <div className="flex items-center gap-3">
              {socials.map((social) => {
                const Icon = socialIcons[social.icon];
                return (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={social.name}
                    aria-label={social.name}
                    style={{ color: social.color }}
                    className="rounded-full border border-white/10 bg-white/[0.04] p-3 backdrop-blur transition-all hover:scale-110 hover:border-white/30"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Арт персонажа / placeholder */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-neon-violet/30 via-transparent to-neon-cyan/20 blur-2xl" />
          <div className="relative aspect-[16/9] animate-float rounded-3xl border border-neon-violet/30 bg-gradient-to-br from-neon-violet/30 via-void-800 to-neon-cyan/25 p-6 shadow-[0_0_80px_-20px_rgba(139,92,246,0.7)] backdrop-blur-xl sm:rounded-[2rem]">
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
