import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clapperboard,
  Heart,
  Home,
  Images,
  Save,
  Share2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import type {
  DonationPanel,
  GalleryItem,
  ManualClip,
  ManualVod,
  SocialLink,
  StreamEntry,
  VTuberConfig,
} from '../../data/vtuberConfig';
import { getArtworkStoragePath, removeArtworkObjects } from '../../lib/artworks';
import { describeSupabaseError, supabase } from '../../lib/supabase';
import { AdminDonationsTab } from './AdminDonationsTab';
import { AdminGalleryTab } from './AdminGalleryTab';
import { AdminHomeTab } from './AdminHomeTab';
import { AdminMediaTab } from './AdminMediaTab';
import { AdminScheduleTab } from './AdminScheduleTab';
import { AdminSocialsTab } from './AdminSocialsTab';
import type { AdminNotice } from './adminTypes';

type AdminTab = 'home' | 'gallery' | 'socials' | 'donations' | 'media' | 'schedule';

const adminTabs: Array<{ id: AdminTab; label: string; icon: LucideIcon }> = [
  { id: 'home', label: 'Главная и Лор', icon: Home },
  { id: 'gallery', label: 'Галерея артов', icon: Images },
  { id: 'socials', label: 'Плитки соцсетей', icon: Share2 },
  { id: 'donations', label: 'Донаты', icon: Heart },
  { id: 'media', label: 'Клипы и VOD', icon: Clapperboard },
  { id: 'schedule', label: 'Расписание', icon: CalendarDays },
];

const saveButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-neon-violet px-5 py-2.5 font-semibold text-white shadow-[0_0_28px_-8px_rgba(139,92,246,0.8)] transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60';

export function AdminEditor() {
  const { config, refresh } = useSiteContent();
  const [draft, setDraft] = useState<VTuberConfig>(config);
  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNotice>(null);
  const [pendingArtworkRemovals, setPendingArtworkRemovals] = useState<string[]>([]);

  // Синхронизируем форму с контекстом (после загрузки из Supabase или сохранения).
  useEffect(() => {
    setDraft(config);
    setPendingArtworkRemovals([]);
  }, [config]);

  const handleGalleryChange = (gallery: GalleryItem[]) => {
    setDraft((current) => ({ ...current, gallery }));
  };

  const handleGalleryAdd = (item: GalleryItem) => {
    setDraft((current) => ({ ...current, gallery: [item, ...current.gallery] }));
  };

  const handleGalleryRemove = (item: GalleryItem) => {
    const storagePath = getArtworkStoragePath(item.imageUrl);
    const storageNotice = storagePath
      ? ' Файл будет удалён из Storage после сохранения.'
      : '';

    if (!window.confirm(`Удалить арт «${item.title}»?${storageNotice}`)) return;

    setDraft((current) => ({
      ...current,
      gallery: current.gallery.filter((art) => art.id !== item.id),
    }));

    if (storagePath) {
      setPendingArtworkRemovals((current) =>
        current.includes(storagePath) ? current : [...current, storagePath],
      );
    }

    setNotice({
      type: 'success',
      text: 'Арт убран из списка. Нажмите «Сохранить изменения», чтобы применить правки.',
    });
  };

  const handleSocialsChange = (socials: SocialLink[]) => {
    setDraft((current) => ({ ...current, socials }));
  };

  const handleDonationUpdate = (id: string, patch: Partial<DonationPanel>) => {
    setDraft((current) => ({
      ...current,
      donations: current.donations.map((donation) =>
        donation.id === id ? { ...donation, ...patch } : donation,
      ),
    }));
  };

  const handleDonationAdd = (donation: DonationPanel) => {
    setDraft((current) => ({ ...current, donations: [donation, ...current.donations] }));
  };

  const handleDonationRemove = (donation: DonationPanel) => {
    const storagePath = getArtworkStoragePath(donation.imageUrl);
    const storageNotice = storagePath
      ? ' Файл баннера будет удалён из Storage после сохранения.'
      : '';

    if (!window.confirm(`Удалить донатную панель «${donation.title}»?${storageNotice}`)) {
      return;
    }

    setDraft((current) => ({
      ...current,
      donations: current.donations.filter((item) => item.id !== donation.id),
    }));

    if (storagePath) {
      setPendingArtworkRemovals((current) =>
        current.includes(storagePath) ? current : [...current, storagePath],
      );
    }

    setNotice({
      type: 'success',
      text: 'Донатная панель убрана из списка. Нажмите «Сохранить изменения», чтобы применить правки.',
    });
  };

  const handleScheduleChange = (schedule: StreamEntry[]) => {
    setDraft((current) => ({ ...current, schedule }));
  };

  const handleManualClipsChange = (manualClips: ManualClip[]) => {
    setDraft((current) => ({ ...current, manualClips }));
  };

  const handleManualVodsChange = (manualVods: ManualVod[]) => {
    setDraft((current) => ({ ...current, manualVods }));
  };

  const handleSave = async () => {
    if (!supabase) {
      setNotice({
        type: 'error',
        text: 'Supabase не настроен: заполните frontend/.env и перезапустите dev-сервер.',
      });
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const { error } = await supabase
        .from('site_content')
        .upsert({ id: 1, data: draft }, { onConflict: 'id' });

      if (error) throw error;

      let storageCleanupError: string | null = null;

      if (pendingArtworkRemovals.length > 0) {
        try {
          await removeArtworkObjects(pendingArtworkRemovals);
        } catch (error) {
          console.warn('[artworks] Не удалось удалить файлы из Storage:', error);
          storageCleanupError = describeSupabaseError(error);
        }
      }

      await refresh();
      setPendingArtworkRemovals([]);

      if (storageCleanupError) {
        setNotice({
          type: 'error',
          text: `Контент сохранён, но файлы из Storage удалить не удалось: ${storageCleanupError}`,
        });
      } else {
        setNotice({
          type: 'success',
          text: 'Все изменения сохранены — они уже отображаются на сайте.',
        });
      }
    } catch (error) {
      setNotice({ type: 'error', text: describeSupabaseError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
      className="space-y-6 pb-16"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">Управление контентом</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
            Вкладки переключают разделы формы, а сохранение записывает весь обновлённый
            конфиг в таблицу <span className="text-neon-cyan">site_content</span> (id = 1).
          </p>
        </div>
        <button type="submit" disabled={saving} className={saveButtonClass}>
          <Save className="h-4 w-4" />
          {saving ? 'Сохранение…' : 'Сохранить изменения'}
        </button>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <p className="leading-relaxed">{notice.text}</p>
        </div>
      )}

      {/* Вкладки */}
      <div
        role="tablist"
        aria-label="Разделы админ-панели"
        className="sticky top-3 z-20 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-void-950/90 p-1.5 backdrop-blur-xl sm:grid-cols-3 lg:grid-cols-6"
      >
        {adminTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`admin-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`admin-panel-${tab.id}`}
              onClick={() => {
                setActiveTab(tab.id);
                setNotice(null);
              }}
              className={[
                'flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-neon-violet/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]'
                  : 'text-mist hover:bg-white/[0.04] hover:text-neon-cyan',
              ].join(' ')}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`admin-panel-${activeTab}`}
        aria-labelledby={`admin-tab-${activeTab}`}
      >
        {activeTab === 'home' && <AdminHomeTab draft={draft} setDraft={setDraft} />}

        {activeTab === 'gallery' && (
          <AdminGalleryTab
            items={draft.gallery}
            onChange={handleGalleryChange}
            onAdd={handleGalleryAdd}
            onRemove={handleGalleryRemove}
            onNotice={setNotice}
          />
        )}

        {activeTab === 'socials' && (
          <AdminSocialsTab socials={draft.socials} onChange={handleSocialsChange} />
        )}

        {activeTab === 'donations' && (
          <AdminDonationsTab
            donations={draft.donations}
            onUpdate={handleDonationUpdate}
            onAdd={handleDonationAdd}
            onRemove={handleDonationRemove}
            onNotice={setNotice}
          />
        )}

        {activeTab === 'media' && (
          <AdminMediaTab
            clips={draft.manualClips ?? []}
            vods={draft.manualVods ?? []}
            onClipsChange={handleManualClipsChange}
            onVodsChange={handleManualVodsChange}
          />
        )}

        {activeTab === 'schedule' && (
          <AdminScheduleTab schedule={draft.schedule} onChange={handleScheduleChange} />
        )}
      </div>

      <div className="flex flex-col items-end gap-2">
        <button type="submit" disabled={saving} className={saveButtonClass}>
          <Save className="h-4 w-4" />
          {saving ? 'Сохранение…' : 'Сохранить изменения'}
        </button>
        <p className="text-xs text-mist/70">
          Сохраняются изменения из всех вкладок сразу.
        </p>
      </div>
    </form>
  );
}
