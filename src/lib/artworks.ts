import { supabase } from './supabase';

export const ARTWORKS_BUCKET = 'artworks';
export const ARTWORK_MAX_SIZE_MB = 10;

/** Расширение для пути в Storage: берём из имени файла или MIME-типа. */
function getFileExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase();

  if (fromName && /^[a-z0-9]+$/.test(fromName)) {
    return fromName;
  }

  const fromMime = file.type.split('/')[1]?.toLowerCase().replace('jpeg', 'jpg');
  return fromMime || 'jpg';
}

/**
 * Из публичного URL вида
 * https://<project>.supabase.co/storage/v1/object/public/artworks/2026-12-12/uuid.jpg
 * возвращает путь внутри бакета: "2026-12-12/uuid.jpg".
 * Для локальных /art/... и внешних URL возвращает null.
 */
export function getArtworkStoragePath(imageUrl: string): string | null {
  const marker = `/storage/v1/object/public/${ARTWORKS_BUCKET}/`;
  const markerIndex = imageUrl.indexOf(marker);

  if (markerIndex === -1) return null;

  const rawPath = imageUrl.slice(markerIndex + marker.length).split(/[?#]/)[0];
  if (!rawPath) return null;

  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

/**
 * Загружает файл в публичный бакет artworks и возвращает его URL.
 * `folder` позволяет разложить файлы по подпапкам, например `donations`.
 */
export async function uploadArtwork(
  file: File,
  folder?: string,
): Promise<{ path: string; publicUrl: string }> {
  if (!supabase) {
    throw new Error('Supabase не настроен: заполните frontend/.env и перезапустите dev-сервер.');
  }

  const ext = getFileExtension(file);
  const datePrefix = new Date().toISOString().slice(0, 10);
  const normalizedFolder = folder?.replace(/^\/+|\/+$/g, '');
  const folderPrefix = normalizedFolder ? `${normalizedFolder}/` : '';
  const path = `${folderPrefix}${datePrefix}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(ARTWORKS_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(ARTWORKS_BUCKET).getPublicUrl(path);

  return { path, publicUrl: data.publicUrl };
}

/** Удаляет файлы из бакета artworks по их путям внутри бакета. */
export async function removeArtworkObjects(paths: string[]): Promise<void> {
  if (!supabase || paths.length === 0) return;

  const { error } = await supabase.storage.from(ARTWORKS_BUCKET).remove(paths);
  if (error) throw error;
}
