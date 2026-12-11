import { useState, type ChangeEvent } from 'react';
import { ImageOff, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type { GalleryItem } from '../../data/vtuberConfig';
import {
  ARTWORK_MAX_SIZE_MB,
  uploadArtwork,
} from '../../lib/artworks';
import { describeSupabaseError } from '../../lib/supabase';
import type { AdminNotice } from './adminTypes';
import { inputClass, labelClass, subtleButtonClass } from './formStyles';

interface AdminGalleryTabProps {
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  onAdd: (item: GalleryItem) => void;
  onRemove: (item: GalleryItem) => void;
  onNotice: (notice: AdminNotice) => void;
}

export function AdminGalleryTab({
  items,
  onChange,
  onAdd,
  onRemove,
  onNotice,
}: AdminGalleryTabProps) {
  const [uploading, setUploading] = useState(false);

  const updateItem = (id: string, patch: Partial<GalleryItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onNotice({ type: 'error', text: 'Выберите файл изображения (PNG, JPG, WebP, GIF или AVIF).' });
      return;
    }

    if (file.size > ARTWORK_MAX_SIZE_MB * 1024 * 1024) {
      onNotice({
        type: 'error',
        text: `Файл больше ${ARTWORK_MAX_SIZE_MB} МБ. Уменьшите изображение и попробуйте снова.`,
      });
      return;
    }

    setUploading(true);
    onNotice(null);

    try {
      const { publicUrl } = await uploadArtwork(file);
      const rawTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();

      onAdd({
        id: crypto.randomUUID(),
        title: rawTitle || 'Новый арт',
        description: '',
        imageUrl: publicUrl,
      });

      onNotice({
        type: 'success',
        text: 'Арт загружен в Storage и добавлен в список. Заполните название и описание, затем нажмите «Сохранить изменения».',
      });
    } catch (error) {
      onNotice({ type: 'error', text: describeSupabaseError(error) });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Галерея артов</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              Загружайте изображения напрямую с компьютера в публичный бакет{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">artworks</code>.
              Файл появляется в Storage сразу, а список сохраняется в конфиг после нажатия
              «Сохранить изменения».
            </p>
          </div>

          <label
            className={`${subtleButtonClass} cursor-pointer ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {uploading ? 'Загрузка…' : 'Загрузить арт'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="sr-only"
              disabled={uploading}
              onChange={handleFileChange}
            />
          </label>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-mist/70">
          PNG, JPG, WebP, GIF или AVIF, до {ARTWORK_MAX_SIZE_MB} МБ. Для загрузки нужен
          авторизованный администратор и настроенные политики Storage из{' '}
          <code className="text-neon-cyan">supabase/site_content.sql</code>.
        </p>
      </GlassCard>

      {items.length === 0 ? (
        <GlassCard className="text-center">
          <ImagePlus className="mx-auto h-10 w-10 text-neon-violet" />
          <h2 className="mt-4 text-xl font-bold text-white">В галерее пока пусто</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-mist">
            Нажмите «Загрузить арт», выберите изображение и сохраните изменения.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <GlassCard key={item.id}>
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-void-900 sm:w-52">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title || 'Арт'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-mist">
                      <ImageOff className="h-7 w-7" />
                      <span className="text-xs">Нет изображения</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-semibold tracking-wider text-mist uppercase">
                      Арт #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Удалить
                    </button>
                  </div>

                  <label className="block">
                    <span className={labelClass}>Название</span>
                    <input
                      value={item.title}
                      onChange={(event) => updateItem(item.id, { title: event.target.value })}
                      className={inputClass}
                      placeholder="Название арта"
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>Описание</span>
                    <textarea
                      value={item.description}
                      onChange={(event) =>
                        updateItem(item.id, { description: event.target.value })
                      }
                      rows={2}
                      className={`${inputClass} resize-y leading-relaxed`}
                      placeholder="Краткое описание или дата"
                    />
                  </label>
                </div>
              </div>
            </GlassCard>
          ))}

          <p className="text-xs leading-relaxed text-mist/70">
            Файлы удаляются из Storage только после нажатия «Сохранить изменения» — так
            можно безопасно отменить правки до сохранения.
          </p>
        </div>
      )}
    </div>
  );
}
