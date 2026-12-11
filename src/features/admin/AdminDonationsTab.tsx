import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Gift,
  ImageOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type { DonationPanel } from '../../data/vtuberConfig';
import { ARTWORK_MAX_SIZE_MB, uploadArtwork } from '../../lib/artworks';
import { describeSupabaseError } from '../../lib/supabase';
import type { AdminNotice } from './adminTypes';
import { inputClass, labelClass, subtleButtonClass } from './formStyles';

interface AdminDonationsTabProps {
  donations: DonationPanel[];
  onUpdate: (id: string, patch: Partial<DonationPanel>) => void;
  onAdd: (donation: DonationPanel) => void;
  onRemove: (donation: DonationPanel) => void;
  onNotice: (notice: AdminNotice) => void;
}

function DonationPreview({ donation }: { donation: DonationPanel }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [donation.imageUrl]);

  const showImage = Boolean(donation.imageUrl) && !imageFailed;

  return (
    <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-void-900 lg:w-72">
      {showImage ? (
        <img
          src={donation.imageUrl}
          alt={donation.title || 'Баннер донатной панели'}
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-mist">
          <ImageOff className="h-7 w-7" />
          <span className="text-xs">Баннер не загружен</span>
        </div>
      )}

      {donation.badge?.trim() ? (
        <span className="absolute top-2 left-2 rounded-full border border-white/20 bg-void-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
          {donation.badge}
        </span>
      ) : null}
    </div>
  );
}

export function AdminDonationsTab({
  donations,
  onUpdate,
  onAdd,
  onRemove,
  onNotice,
}: AdminDonationsTabProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const handleAdd = () => {
    onAdd({
      id: crypto.randomUUID(),
      title: 'Новая донатная панель',
      description: '',
      imageUrl: '',
      url: '',
      badge: '',
    });

    onNotice({
      type: 'success',
      text: 'Новая донатная панель добавлена. Заполните поля и сохраните изменения.',
    });
  };

  const handleFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
    donationId: string,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onNotice({
        type: 'error',
        text: 'Выберите файл изображения (PNG, JPG, WebP, GIF или AVIF).',
      });
      return;
    }

    if (file.size > ARTWORK_MAX_SIZE_MB * 1024 * 1024) {
      onNotice({
        type: 'error',
        text: `Файл больше ${ARTWORK_MAX_SIZE_MB} МБ. Уменьшите изображение и попробуйте снова.`,
      });
      return;
    }

    setUploadingId(donationId);
    onNotice(null);

    try {
      const { publicUrl } = await uploadArtwork(file, 'donations');
      onUpdate(donationId, { imageUrl: publicUrl });

      onNotice({
        type: 'success',
        text: 'Баннер загружен в Storage (папка donations) и подставлен в панель. Не забудьте сохранить изменения.',
      });
    } catch (error) {
      onNotice({ type: 'error', text: describeSupabaseError(error) });
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Донатные панели</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              Управляйте карточками на странице{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">
                /donate
              </code>
              . Баннеры загружаются в публичный бакет{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">
                artworks
              </code>{' '}
              в подпапку <code className="text-neon-cyan">donations/…</code>.
            </p>
          </div>

          <button type="button" onClick={handleAdd} className={subtleButtonClass}>
            <Plus className="h-4 w-4" />
            Добавить панель
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-mist/70">
          PNG, JPG, WebP, GIF или AVIF, до {ARTWORK_MAX_SIZE_MB} МБ. Список панелей и
          ссылки сохраняются в конфиг после нажатия «Сохранить изменения».
        </p>
      </GlassCard>

      {donations.length === 0 ? (
        <GlassCard className="text-center">
          <Gift className="mx-auto h-10 w-10 text-neon-violet" />
          <h2 className="mt-4 text-xl font-bold text-white">Донатных панелей пока нет</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
            Нажмите «Добавить панель», заполните название и ссылку, затем загрузите баннер.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {donations.map((donation, index) => {
            const isUploading = uploadingId === donation.id;

            return (
              <GlassCard key={donation.id}>
                <div className="flex flex-col gap-5 lg:flex-row">
                  <DonationPreview donation={donation} />

                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-xs font-semibold tracking-wider text-mist uppercase">
                        Панель #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(donation)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Удалить
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className={labelClass}>Название платформы</span>
                        <input
                          value={donation.title}
                          onChange={(event) =>
                            onUpdate(donation.id, { title: event.target.value })
                          }
                          className={inputClass}
                          placeholder="Например, Boosty — поддержка"
                        />
                      </label>

                      <label className="block">
                        <span className={labelClass}>Бейдж (необязательно)</span>
                        <input
                          value={donation.badge ?? ''}
                          onChange={(event) =>
                            onUpdate(donation.id, { badge: event.target.value })
                          }
                          className={inputClass}
                          placeholder="Основной, Подписка, Подарки…"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className={labelClass}>Ссылка на донат</span>
                      <input
                        value={donation.url}
                        onChange={(event) =>
                          onUpdate(donation.id, { url: event.target.value })
                        }
                        className={inputClass}
                        placeholder="https://..."
                      />
                    </label>

                    <label className="block">
                      <span className={labelClass}>Описание</span>
                      <textarea
                        value={donation.description}
                        onChange={(event) =>
                          onUpdate(donation.id, { description: event.target.value })
                        }
                        rows={3}
                        className={`${inputClass} resize-y leading-relaxed`}
                        placeholder="Что даёт поддержка и какие есть условия"
                      />
                    </label>

                    <div>
                      <span className={labelClass}>Баннер и URL изображения</span>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={donation.imageUrl}
                          onChange={(event) =>
                            onUpdate(donation.id, { imageUrl: event.target.value })
                          }
                          className={inputClass}
                          placeholder="/art/... или https://..."
                        />

                        <label
                          className={`${subtleButtonClass} shrink-0 cursor-pointer justify-center ${
                            uploadingId ? 'pointer-events-none opacity-60' : ''
                          }`}
                        >
                          {isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          {isUploading ? 'Загрузка…' : 'Загрузить баннер'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                            className="sr-only"
                            disabled={uploadingId !== null}
                            onChange={(event) => handleFileChange(event, donation.id)}
                          />
                        </label>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-mist/60">
                        Можно вставить готовую ссылку вручную или загрузить новый файл.
                        Рекомендуемое соотношение сторон — 16:9.
                      </p>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}

          <p className="text-xs leading-relaxed text-mist/70">
            Файлы баннеров удалённых панелей удаляются из Storage только после нажатия
            «Сохранить изменения» — до этого правки можно безопасно отменить.
          </p>
        </div>
      )}
    </div>
  );
}
