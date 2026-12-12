import { useEffect, useState } from 'react';
import { Clapperboard, Film, ImageOff, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type { ManualClip, ManualVod } from '../../data/vtuberConfig';
import { extractClipSlug, extractVideoId } from '../../lib/twitchMedia';
import { inputClass, labelClass, subtleButtonClass } from './formStyles';

interface AdminMediaTabProps {
  clips: ManualClip[];
  vods: ManualVod[];
  onClipsChange: (clips: ManualClip[]) => void;
  onVodsChange: (vods: ManualVod[]) => void;
}

function toDateInputValue(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  return new Date(timestamp).toISOString().slice(0, 10);
}

function fromDateInputValue(value: string): string {
  return value ? `${value}T12:00:00.000Z` : '';
}

function MediaPreview({ url, kind }: { url: string; kind: 'clip' | 'vod' }) {
  const [failed, setFailed] = useState(false);
  const Icon = kind === 'vod' ? Film : Clapperboard;

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url || failed) {
    return (
      <span className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-void-900/70">
        <Icon className="h-5 w-5 text-mist/40" />
      </span>
    );
  }

  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-14 w-24 shrink-0 rounded-lg border border-white/10 object-cover"
    />
  );
}

export function AdminMediaTab({
  clips,
  vods,
  onClipsChange,
  onVodsChange,
}: AdminMediaTabProps) {
  const updateClip = (id: string, patch: Partial<ManualClip>) => {
    onClipsChange(clips.map((clip) => (clip.id === id ? { ...clip, ...patch } : clip)));
  };

  const addClip = () => {
    onClipsChange([
      {
        id: `clip-${crypto.randomUUID()}`,
        clipId: '',
        title: 'Новый клип',
        views: 0,
        date: new Date().toISOString().slice(0, 10),
        author: '',
        category: '',
        thumbnailUrl: '',
        durationSeconds: 0,
      },
      ...clips,
    ]);
  };

  const removeClip = (clip: ManualClip) => {
    if (!window.confirm(`Удалить клип «${clip.title || 'Без названия'}»?`)) return;
    onClipsChange(clips.filter((item) => item.id !== clip.id));
  };

  const updateVod = (id: string, patch: Partial<ManualVod>) => {
    onVodsChange(vods.map((vod) => (vod.id === id ? { ...vod, ...patch } : vod)));
  };

  const addVod = () => {
    onVodsChange([
      {
        id: `vod-${crypto.randomUUID()}`,
        videoId: '',
        title: 'Новая запись',
        views: 0,
        date: new Date().toISOString().slice(0, 10),
        duration: '',
        category: '',
        thumbnailUrl: '',
      },
      ...vods,
    ]);
  };

  const removeVod = (vod: ManualVod) => {
    if (!window.confirm(`Удалить запись «${vod.title || 'Без названия'}»?`)) return;
    onVodsChange(vods.filter((item) => item.id !== vod.id));
  };

  return (
    <div className="space-y-8">
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Клипы и VOD</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              Закрепите любимые клипы и записи стримов. При наличии ключей Twitch
              API на странице «Стрим» автоматически показываются свежие данные
              канала, а эти карточки добавляются к ним как закреплённые. Без ключей
              витрина работает только на записях из этого раздела.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={addClip} className={subtleButtonClass}>
              <Plus className="h-4 w-4" />
              Добавить клип
            </button>
            <button type="button" onClick={addVod} className={subtleButtonClass}>
              <Plus className="h-4 w-4" />
              Добавить запись
            </button>
          </div>
        </div>
      </GlassCard>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Clapperboard className="h-5 w-5 text-neon-fuchsia" />
          <h3 className="text-lg font-bold text-white">Клипы</h3>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-mist">
            {clips.length}
          </span>
        </div>

        {clips.length === 0 ? (
          <GlassCard className="border-dashed text-center">
            <Clapperboard className="mx-auto h-9 w-9 text-mist/40" />
            <h4 className="mt-3 font-bold text-white">Клипов пока нет</h4>
            <p className="mt-1.5 text-sm text-mist">
              Нажмите «Добавить клип» и вставьте ссылку или ID клипа Twitch.
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-4">
            {clips.map((clip) => {
              const extractedId = extractClipSlug(clip.clipId);

              return (
                <GlassCard key={clip.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <MediaPreview
                        url={clip.thumbnailUrl ?? ''}
                        kind="clip"
                      />
                      <div className="min-w-0">
                        <h4 className="truncate font-bold text-white">
                          {clip.title || 'Без названия'}
                        </h4>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-mist">
                          <Clapperboard className="h-3.5 w-3.5 text-neon-fuchsia" />
                          ID: {extractedId || 'не указан'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeClip(clip)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Удалить клип
                    </button>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="block sm:col-span-2">
                      <span className={labelClass}>Ссылка или ID клипа Twitch</span>
                      <input
                        value={clip.clipId}
                        onChange={(event) =>
                          updateClip(clip.id, { clipId: event.target.value })
                        }
                        className={inputClass}
                        placeholder="https://clips.twitch.tv/Slug-hash или Slug-hash"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Название</span>
                      <input
                        value={clip.title}
                        onChange={(event) =>
                          updateClip(clip.id, { title: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Название клипа"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Просмотры</span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={clip.views}
                        onChange={(event) =>
                          updateClip(clip.id, {
                            views: Math.max(0, Number(event.target.value) || 0),
                          })
                        }
                        className={inputClass}
                        placeholder="0"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Дата</span>
                      <input
                        type="date"
                        value={toDateInputValue(clip.date)}
                        onChange={(event) =>
                          updateClip(clip.id, {
                            date: fromDateInputValue(event.target.value),
                          })
                        }
                        className={inputClass}
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Автор клипа</span>
                      <input
                        value={clip.author ?? ''}
                        onChange={(event) =>
                          updateClip(clip.id, { author: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Ник автора клипа"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Категория / игра</span>
                      <input
                        value={clip.category ?? ''}
                        onChange={(event) =>
                          updateClip(clip.id, { category: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Например, Just Chatting"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Превью (URL)</span>
                      <input
                        value={clip.thumbnailUrl ?? ''}
                        onChange={(event) =>
                          updateClip(clip.id, { thumbnailUrl: event.target.value })
                        }
                        className={inputClass}
                        placeholder="https://... (необязательно)"
                      />
                    </label>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Film className="h-5 w-5 text-neon-cyan" />
          <h3 className="text-lg font-bold text-white">Записи стримов</h3>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-mist">
            {vods.length}
          </span>
        </div>

        {vods.length === 0 ? (
          <GlassCard className="border-dashed text-center">
            <ImageOff className="mx-auto h-9 w-9 text-mist/40" />
            <h4 className="mt-3 font-bold text-white">Записей пока нет</h4>
            <p className="mt-1.5 text-sm text-mist">
              Нажмите «Добавить запись» и вставьте ссылку или ID видео Twitch.
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-4">
            {vods.map((vod) => {
              const extractedId = extractVideoId(vod.videoId);

              return (
                <GlassCard key={vod.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <MediaPreview url={vod.thumbnailUrl ?? ''} kind="vod" />
                      <div className="min-w-0">
                        <h4 className="truncate font-bold text-white">
                          {vod.title || 'Без названия'}
                        </h4>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-mist">
                          <Film className="h-3.5 w-3.5 text-neon-cyan" />
                          ID: {extractedId || 'не указан'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeVod(vod)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Удалить запись
                    </button>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="block sm:col-span-2">
                      <span className={labelClass}>Ссылка или ID записи Twitch</span>
                      <input
                        value={vod.videoId}
                        onChange={(event) =>
                          updateVod(vod.id, { videoId: event.target.value })
                        }
                        className={inputClass}
                        placeholder="https://www.twitch.tv/videos/2955348758 или 2955348758"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Название</span>
                      <input
                        value={vod.title}
                        onChange={(event) =>
                          updateVod(vod.id, { title: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Название записи"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Просмотры</span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={vod.views}
                        onChange={(event) =>
                          updateVod(vod.id, {
                            views: Math.max(0, Number(event.target.value) || 0),
                          })
                        }
                        className={inputClass}
                        placeholder="0"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Дата</span>
                      <input
                        type="date"
                        value={toDateInputValue(vod.date)}
                        onChange={(event) =>
                          updateVod(vod.id, {
                            date: fromDateInputValue(event.target.value),
                          })
                        }
                        className={inputClass}
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Длительность</span>
                      <input
                        value={vod.duration}
                        onChange={(event) =>
                          updateVod(vod.id, { duration: event.target.value })
                        }
                        className={inputClass}
                        placeholder="3:32:30"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Категория / игра</span>
                      <input
                        value={vod.category ?? ''}
                        onChange={(event) =>
                          updateVod(vod.id, { category: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Например, Just Chatting"
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Превью (URL)</span>
                      <input
                        value={vod.thumbnailUrl ?? ''}
                        onChange={(event) =>
                          updateVod(vod.id, { thumbnailUrl: event.target.value })
                        }
                        className={inputClass}
                        placeholder="https://... (необязательно)"
                      />
                    </label>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
