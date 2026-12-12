import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Clapperboard,
  Clock3,
  Eye,
  Film,
  History,
  Loader2,
  Pin,
  Play,
  Sparkles,
  Twitch,
  UserRound,
  X,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { useSiteContent } from '../../context/SiteContentContext';
import { useTwitchMedia } from '../../hooks/useTwitchMedia';
import {
  clipPeriodOptions,
  formatMediaDate,
  formatMediaViews,
  type ClipPeriod,
  type MediaClip,
  type MediaVod,
} from '../../lib/twitchMedia';

interface TwitchMediaShowcaseProps {
  channel: string;
}

type ActivePlayer =
  | { kind: 'clip'; clip: MediaClip }
  | { kind: 'vod'; vod: MediaVod };

interface MediaThumbProps {
  src: string;
  alt: string;
  kind?: 'clip' | 'vod';
}

function MediaThumb({ src, alt, kind = 'clip' }: MediaThumbProps) {
  const [failed, setFailed] = useState(false);
  const Icon = kind === 'vod' ? Film : Clapperboard;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neon-violet/20 via-void-900 to-neon-cyan/15">
        <Icon className="h-12 w-12 text-mist/45" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
    />
  );
}

function PlayOverlay({ label }: { label: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-void-950/80 via-void-950/10 to-transparent">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-void-950/70 text-white shadow-[0_0_32px_-6px_rgba(139,92,246,0.9)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
        <Play className="ml-0.5 h-6 w-6 fill-current" />
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function MediaMeta({
  vod,
  className = '',
}: {
  vod: MediaVod;
  className?: string;
}) {
  return (
    <span className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-mist ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5 text-neon-cyan" />
        {formatMediaDate(vod.date)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock3 className="h-3.5 w-3.5 text-neon-fuchsia" />
        {vod.duration}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Eye className="h-3.5 w-3.5 text-neon-violet" />
        {formatMediaViews(vod.views)}
      </span>
      {vod.category ? <span className="text-mist/70">{vod.category}</span> : null}
    </span>
  );
}

function VodCard({ vod, onPlay }: { vod: MediaVod; onPlay: (vod: MediaVod) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPlay(vod)}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] text-left backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-neon-cyan/50 hover:bg-white/[0.06] hover:shadow-[0_0_40px_-14px_rgba(34,211,238,0.65)] focus-visible:ring-2 focus-visible:ring-neon-cyan/60 focus-visible:outline-none"
    >
      <span className="relative block aspect-video overflow-hidden bg-void-950">
        <MediaThumb src={vod.thumbnailUrl} alt={vod.title} kind="vod" />
        <PlayOverlay label={`Смотреть запись «${vod.title}»`} />
        <span className="absolute right-2.5 bottom-2.5 rounded-md border border-white/15 bg-void-950/80 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {vod.duration}
        </span>
        {vod.source === 'manual' ? (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-neon-fuchsia/35 bg-void-950/75 px-2 py-1 text-[10px] font-semibold text-neon-fuchsia backdrop-blur-sm">
            <Pin className="h-3 w-3" />
            Закреплено
          </span>
        ) : null}
      </span>

      <span className="block p-4">
        <span className="line-clamp-2 block min-h-[2.5rem] font-semibold leading-snug text-white transition-colors group-hover:text-neon-cyan">
          {vod.title}
        </span>
        <MediaMeta vod={vod} className="mt-3" />
      </span>
    </button>
  );
}

function ClipCard({ clip, onPlay }: { clip: MediaClip; onPlay: (clip: MediaClip) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPlay(clip)}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] text-left backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-neon-fuchsia/50 hover:bg-white/[0.06] hover:shadow-[0_0_40px_-14px_rgba(232,121,249,0.6)] focus-visible:ring-2 focus-visible:ring-neon-fuchsia/60 focus-visible:outline-none"
    >
      <span className="relative block aspect-video overflow-hidden bg-void-950">
        <MediaThumb src={clip.thumbnailUrl} alt={clip.title} />
        <PlayOverlay label={`Смотреть клип «${clip.title}»`} />
        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md border border-white/15 bg-void-950/80 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Eye className="h-3 w-3 text-neon-cyan" />
          {formatMediaViews(clip.views)}
        </span>
        {clip.source === 'manual' ? (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-neon-fuchsia/35 bg-void-950/75 px-2 py-1 text-[10px] font-semibold text-neon-fuchsia backdrop-blur-sm">
            <Pin className="h-3 w-3" />
            Закреплено
          </span>
        ) : null}
      </span>

      <span className="block p-4">
        <span className="line-clamp-2 block min-h-[2.5rem] font-semibold leading-snug text-white transition-colors group-hover:text-neon-fuchsia">
          {clip.title}
        </span>
        <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-mist">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5 text-neon-violet" />
            {clip.author}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-neon-cyan" />
            {formatMediaDate(clip.date)}
          </span>
          {clip.category ? <span className="text-mist/70">{clip.category}</span> : null}
        </span>
      </span>
    </button>
  );
}

function MediaPlayerModal({
  active,
  onClose,
}: {
  active: ActivePlayer | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!active) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, onClose]);

  if (!active) return null;

  const hostname = window.location.hostname;
  const parent = encodeURIComponent(hostname);
  const title = active.kind === 'clip' ? active.clip.title : active.vod.title;
  const subtitle =
    active.kind === 'clip'
      ? `Клип · ${active.clip.author}`
      : `Запись стрима · ${active.vod.duration}`;
  const src =
    active.kind === 'clip'
      ? `https://clips.twitch.tv/embed?clip=${encodeURIComponent(active.clip.clipId)}&parent=${parent}&autoplay=false`
      : `https://player.twitch.tv/?video=${encodeURIComponent(active.vod.videoId)}&parent=${parent}&autoplay=false`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Закрыть плеер"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-void-950/95 backdrop-blur-md"
        tabIndex={-1}
      />

      <div className="relative z-10 w-full max-w-5xl overflow-hidden rounded-2xl border border-neon-violet/35 bg-void-900 shadow-[0_0_80px_-18px_rgba(139,92,246,0.8)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-white/[0.03] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[0.2em] text-neon-cyan uppercase">
              {subtitle}
            </p>
            <h3 className="mt-1 truncate font-bold text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Закрыть"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300 focus-visible:ring-2 focus-visible:ring-neon-violet/60 focus-visible:outline-none"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          <iframe
            src={src}
            title={`Плеер Twitch: ${title}`}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

export function TwitchMediaShowcase({ channel }: TwitchMediaShowcaseProps) {
  const { config } = useSiteContent();
  const [period, setPeriod] = useState<ClipPeriod>('week');
  const [playingTop, setPlayingTop] = useState(false);
  const [activePlayer, setActivePlayer] = useState<ActivePlayer | null>(null);

  const {
    topClip,
    topClipIsPeriodFallback,
    clips,
    latestVod,
    pastVods,
    usingTwitchApi,
    apiConfigured,
    loading,
    error,
  } = useTwitchMedia({
    channel,
    period,
    manualClips: config.manualClips ?? [],
    manualVods: config.manualVods ?? [],
  });

  const hostname = window.location.hostname;
  const parent = encodeURIComponent(hostname);
  const clipPeriodLabel =
    clipPeriodOptions.find((option) => option.id === period)?.label ?? 'За всё время';
  const topClipSrc = topClip
    ? `https://clips.twitch.tv/embed?clip=${encodeURIComponent(topClip.clipId)}&parent=${parent}&autoplay=false`
    : '';
  const latestVodSrc = latestVod
    ? `https://player.twitch.tv/?video=${encodeURIComponent(latestVod.videoId)}&parent=${parent}&autoplay=false`
    : '';
  const clipsUrl = `https://www.twitch.tv/${encodeURIComponent(channel)}/clips`;
  const videosUrl = `https://www.twitch.tv/${encodeURIComponent(channel)}/videos`;

  useEffect(() => {
    setPlayingTop(false);
  }, [period, topClip?.key]);

  const sourceLabel = usingTwitchApi ? 'Twitch API' : 'Ручная витрина';
  const sourceHint = usingTwitchApi
    ? 'Данные Twitch Helix API плюс закреплённые вручную записи'
    : error
      ? `Twitch API недоступен: ${error}. Показана ручная подборка.`
      : apiConfigured
        ? 'Twitch API временно недоступен — показана ручная подборка'
        : 'Ключи Twitch API не заданы — показана ручная подборка';

  return (
    <section aria-labelledby="twitch-media-heading" className="pb-6">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-neon-cyan uppercase">
              Медиатека канала
            </p>
            <h2
              id="twitch-media-heading"
              className="text-3xl font-bold text-white sm:text-4xl"
            >
              Клипы <span className="text-neon-fuchsia">и записи стримов</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
              Самые просматриваемые моменты и архив эфиров. Клипы и записи можно
              закрепить вручную в админке — они останутся на витрине, даже если
              Twitch API временно недоступен.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              title={sourceHint}
              className={[
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wider uppercase',
                usingTwitchApi
                  ? 'border-neon-cyan/35 bg-neon-cyan/10 text-neon-cyan'
                  : 'border-neon-violet/35 bg-neon-violet/10 text-neon-fuchsia',
              ].join(' ')}
            >
              <Twitch className="h-3.5 w-3.5" />
              {sourceLabel}
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            </span>

            <a
              href={clipsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-mist uppercase transition-colors hover:border-neon-fuchsia/50 hover:text-neon-fuchsia"
            >
              Все клипы
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Топ клип */}
        <div className="mt-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="flex items-center gap-2 text-xl font-bold text-white">
              <Sparkles className="h-5 w-5 text-neon-fuchsia" />
              Топ клип
              <span className="rounded-full border border-neon-fuchsia/30 bg-neon-fuchsia/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neon-fuchsia uppercase">
                хит периода
              </span>
            </h3>

            <div
              role="group"
              aria-label="Период для выбора топ-клипа"
              className="inline-flex w-fit rounded-xl border border-white/10 bg-white/[0.04] p-1"
            >
              {clipPeriodOptions.map((option) => {
                const isActive = option.id === period;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPeriod(option.id)}
                    aria-pressed={isActive}
                    className={[
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-neon-violet/25 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]'
                        : 'text-mist hover:bg-white/[0.05] hover:text-neon-cyan',
                    ].join(' ')}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {topClip ? (
            <GlassCard className="mt-4 overflow-hidden !p-0 border-neon-fuchsia/30 bg-gradient-to-br from-neon-violet/15 via-white/[0.04] to-neon-cyan/10">
              <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-neon-fuchsia/15 blur-3xl" />
              <div className="relative grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <div className="relative aspect-video overflow-hidden border-b border-white/10 bg-void-950 lg:border-r lg:border-b-0">
                  {playingTop ? (
                    <iframe
                      src={topClipSrc}
                      title={`Топ клип Twitch: ${topClip.title}`}
                      allow="autoplay; fullscreen"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingTop(true)}
                      aria-label={`Смотреть топ клип «${topClip.title}»`}
                      className="group relative block h-full w-full text-left"
                    >
                      <MediaThumb src={topClip.thumbnailUrl} alt={topClip.title} />
                      <span className="absolute inset-0 bg-gradient-to-t from-void-950/75 via-void-950/5 to-transparent" />
                      <PlayOverlay label={`Смотреть топ клип «${topClip.title}»`} />
                      <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-void-950/75 px-3 py-1 text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-sm">
                        Нажмите, чтобы включить
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-fuchsia/35 bg-neon-fuchsia/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-neon-fuchsia uppercase">
                        <Sparkles className="h-3 w-3" />
                        {clipPeriodLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-mist">
                        {topClip.source === 'manual' ? (
                          <Pin className="h-3 w-3 text-neon-violet" />
                        ) : (
                          <Twitch className="h-3 w-3 text-neon-cyan" />
                        )}
                        {topClip.source === 'manual' ? 'Закреплено вручную' : 'Twitch API'}
                      </span>
                    </div>

                    <h4 className="mt-4 text-2xl font-black leading-tight text-white sm:text-3xl">
                      {topClip.title}
                    </h4>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-mist">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5 text-neon-violet" />
                        {topClip.author}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-neon-cyan" />
                        {formatMediaDate(topClip.date)}
                      </span>
                      {topClip.category ? (
                        <span className="text-mist/70">{topClip.category}</span>
                      ) : null}
                    </div>

                    {topClipIsPeriodFallback ? (
                      <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
                        За выбранный период свежих клипов нет — показываем лучший клип
                        за всё время.
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-5">
                    <div>
                      <p className="flex items-center gap-2 text-2xl font-black text-white">
                        <Eye className="h-5 w-5 text-neon-cyan" />
                        {formatMediaViews(topClip.views)}
                      </p>
                      <p className="mt-1 text-xs text-mist/60">за выбранный период</p>
                    </div>

                    {playingTop ? (
                      <a
                        href={topClip.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-neon-violet/30 bg-neon-violet/10 px-4 py-2.5 text-sm font-semibold text-neon-fuchsia transition-colors hover:border-neon-violet/60 hover:bg-neon-violet/20"
                      >
                        Открыть на Twitch
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPlayingTop(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-neon-violet px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_28px_-8px_rgba(139,92,246,0.8)] transition-transform hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-neon-fuchsia/60 focus-visible:outline-none"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Смотреть клип
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="mt-4 border-dashed text-center">
              <Clapperboard className="mx-auto h-10 w-10 text-mist/40" />
              <h4 className="mt-3 text-lg font-bold text-white">Клипов пока нет</h4>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
                Добавьте любимые клипы во вкладке «Клипы и VOD» в админке или
                подключите Twitch API, чтобы витрина заполнялась автоматически.
              </p>
              <a
                href={clipsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-neon-cyan transition-colors hover:text-white"
              >
                Открыть клипы на Twitch
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </GlassCard>
          )}
        </div>

        {/* Записи стримов */}
        <div className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xl font-bold text-white">
              <Film className="h-5 w-5 text-neon-cyan" />
              Записи стримов
              <span className="rounded-full border border-neon-cyan/30 bg-neon-cyan/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neon-cyan uppercase">
                VOD
              </span>
            </h3>

            <a
              href={videosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-mist transition-colors hover:text-neon-cyan"
            >
              Архив канала
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {latestVod ? (
            <>
              <GlassCard className="mt-4 overflow-hidden !p-0 border-neon-cyan/25 bg-gradient-to-br from-neon-cyan/10 via-white/[0.04] to-neon-violet/10">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div>
                    <p className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-neon-cyan uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      Последний стрим
                    </p>
                    <h4 className="mt-1.5 max-w-3xl text-lg font-bold leading-snug text-white">
                      {latestVod.title}
                    </h4>
                  </div>
                  {latestVod.source === 'manual' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-fuchsia/35 bg-neon-fuchsia/10 px-2.5 py-1 text-[10px] font-semibold text-neon-fuchsia">
                      <Pin className="h-3 w-3" />
                      Закреплено вручную
                    </span>
                  ) : null}
                </div>

                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={latestVodSrc}
                    title={`Последняя запись стрима: ${latestVod.title}`}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>

                <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <MediaMeta vod={latestVod} />
                  <a
                    href={latestVod.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-mist transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
                  >
                    Открыть на Twitch
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </GlassCard>

              {pastVods.length > 0 ? (
                <>
                  <div className="mt-6 flex items-center gap-2">
                    <History className="h-4 w-4 text-neon-violet" />
                    <h4 className="font-bold text-white">Прошлые записи</h4>
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-mist">
                      {pastVods.length}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {pastVods.map((vod) => (
                      <VodCard
                        key={vod.key}
                        vod={vod}
                        onPlay={(selectedVod) =>
                          setActivePlayer({ kind: 'vod', vod: selectedVod })
                        }
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <GlassCard className="mt-4 border-dashed text-center">
              <Film className="mx-auto h-10 w-10 text-mist/40" />
              <h4 className="mt-3 text-lg font-bold text-white">Записей пока нет</h4>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
                Доступных записей нет: Twitch API не настроен или не вернул данные.
                Добавьте VOD во вкладке «Клипы и VOD» в админке.
              </p>
            </GlassCard>
          )}
        </div>

        {/* Свежие клипы */}
        <div className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xl font-bold text-white">
              <Clapperboard className="h-5 w-5 text-neon-fuchsia" />
              Свежие клипы
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-mist">
                {clips.length}
              </span>
            </h3>

            <a
              href={clipsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-mist transition-colors hover:text-neon-fuchsia"
            >
              Смотреть все
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {clips.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clips.map((clip) => (
                <ClipCard
                  key={clip.key}
                  clip={clip}
                  onPlay={(selectedClip) =>
                    setActivePlayer({ kind: 'clip', clip: selectedClip })
                  }
                />
              ))}
            </div>
          ) : (
            <GlassCard className="mt-4 border-dashed text-center">
              <Clapperboard className="mx-auto h-9 w-9 text-mist/40" />
              <h4 className="mt-3 font-bold text-white">
                {topClip ? 'Других клипов нет' : 'Клипов пока нет'}
              </h4>
              <p className="mt-1.5 text-sm text-mist">
                {topClip
                  ? 'За выбранный период доступен только один клип — он показан выше.'
                  : 'За выбранный период клипов не нашлось. Добавьте их в админке или смените период.'}
              </p>
            </GlassCard>
          )}
        </div>
      </div>

      <MediaPlayerModal active={activePlayer} onClose={() => setActivePlayer(null)} />
    </section>
  );
}
