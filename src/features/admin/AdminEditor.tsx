import { useEffect, useState } from 'react';
import { CheckCircle2, Save, XCircle } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { useSiteContent } from '../../context/SiteContentContext';
import { describeSupabaseError, supabase } from '../../lib/supabase';
import type { StreamEntry, VTuberConfig } from '../../data/vtuberConfig';
import { inputClass, labelClass } from './formStyles';
import { TagEditor } from './TagEditor';
import { TextListEditor } from './TextListEditor';

type Notice = { type: 'success' | 'error'; text: string } | null;

const saveButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-neon-violet px-5 py-2.5 font-semibold text-white shadow-[0_0_28px_-8px_rgba(139,92,246,0.8)] transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60';

export function AdminEditor() {
  const { config, refresh } = useSiteContent();
  const [draft, setDraft] = useState<VTuberConfig>(config);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  // Синхронизируем форму с контекстом (после загрузки из Supabase или сохранения).
  useEffect(() => {
    setDraft(config);
  }, [config]);

  const setProfileField = (field: keyof VTuberConfig['profile'], value: string) => {
    setDraft((current) => ({
      ...current,
      profile: { ...current.profile, [field]: value } as VTuberConfig['profile'],
    }));
  };

  const setTraitText = (field: 'debutDate' | 'birthday' | 'height' | 'fanName', value: string) => {
    setDraft((current) => ({
      ...current,
      about: {
        ...current.about,
        traits: { ...current.about.traits, [field]: value },
      },
    }));
  };

  const setTraitList = (field: 'favoriteGames' | 'hashtags', value: string[]) => {
    setDraft((current) => ({
      ...current,
      about: {
        ...current.about,
        traits: { ...current.about.traits, [field]: value },
      },
    }));
  };

  const setContactField = (field: keyof VTuberConfig['contacts'], value: string) => {
    setDraft((current) => ({
      ...current,
      contacts: { ...current.contacts, [field]: value } as VTuberConfig['contacts'],
    }));
  };

  const updateLore = (lore: string[]) => {
    setDraft((current) => ({ ...current, about: { ...current.about, lore } }));
  };

  const updateFacts = (facts: string[]) => {
    setDraft((current) => ({ ...current, about: { ...current.about, facts } }));
  };

  const updateSocial = (id: string, url: string) => {
    setDraft((current) => ({
      ...current,
      socials: current.socials.map((social) =>
        social.id === id ? { ...social, url } : social,
      ),
    }));
  };

  const updateSchedule = (index: number, patch: Partial<StreamEntry>) => {
    setDraft((current) => ({
      ...current,
      schedule: current.schedule.map((entry, itemIndex) =>
        itemIndex === index ? { ...entry, ...patch } : entry,
      ),
    }));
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

      await refresh();
      setNotice({
        type: 'success',
        text: 'Изменения сохранены — они уже отображаются на главной странице.',
      });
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
      className="space-y-8 pb-16"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">Управление контентом</h1>
          <p className="mt-2 text-sm text-mist">
            Данные сохраняются в таблицу <span className="text-neon-cyan">site_content</span>{' '}
            (id = 1). Изменения применяются к сайту сразу после сохранения.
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

      {/* Профиль */}
      <GlassCard>
        <h2 className="mb-5 text-xl font-bold text-white">Профиль</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Имя</span>
            <input
              value={draft.profile.name}
              onChange={(event) => setProfileField('name', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Никнейм</span>
            <input
              value={draft.profile.nickname}
              onChange={(event) => setProfileField('nickname', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClass}>Слоган</span>
            <input
              value={draft.profile.slogan}
              onChange={(event) => setProfileField('slogan', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClass}>Приветствие на главной</span>
            <textarea
              value={draft.profile.greeting}
              onChange={(event) => setProfileField('greeting', event.target.value)}
              rows={3}
              className={`${inputClass} resize-y leading-relaxed`}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Путь к аватару</span>
            <input
              value={draft.profile.avatarImage}
              onChange={(event) => setProfileField('avatarImage', event.target.value)}
              placeholder="/art/avatar.png"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Путь к арту 16:9</span>
            <input
              value={draft.profile.artImage}
              onChange={(event) => setProfileField('artImage', event.target.value)}
              placeholder="/art/hero.png"
              className={inputClass}
            />
          </label>
        </div>
      </GlassCard>

      {/* Лор */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Лор персонажа</h2>
        <p className="mb-5 text-sm text-mist">Абзацы отображаются в секции «Обо мне».</p>
        <TextListEditor
          values={draft.about.lore}
          onChange={updateLore}
          addLabel="Добавить абзац"
          placeholder="Текст абзаца лора"
        />
      </GlassCard>

      {/* Факты */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Интересные факты</h2>
        <p className="mb-5 text-sm text-mist">Список фактов с галочками на странице.</p>
        <TextListEditor
          values={draft.about.facts}
          onChange={updateFacts}
          addLabel="Добавить факт"
          placeholder="Текст факта"
          rows={2}
        />
      </GlassCard>

      {/* Досье */}
      <GlassCard>
        <h2 className="mb-5 text-xl font-bold text-white">Досье персонажа</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Дата дебюта</span>
            <input
              value={draft.about.traits.debutDate}
              onChange={(event) => setTraitText('debutDate', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>День рождения</span>
            <input
              value={draft.about.traits.birthday}
              onChange={(event) => setTraitText('birthday', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Рост</span>
            <input
              value={draft.about.traits.height}
              onChange={(event) => setTraitText('height', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Фандом-имя</span>
            <input
              value={draft.about.traits.fanName}
              onChange={(event) => setTraitText('fanName', event.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-6">
          <span className={labelClass}>Любимые игры</span>
          <TagEditor
            values={draft.about.traits.favoriteGames}
            onChange={(values) => setTraitList('favoriteGames', values)}
            placeholder="Название игры"
          />
        </div>

        <div className="mt-6">
          <span className={labelClass}>Хештеги для артов и клипов</span>
          <TagEditor
            values={draft.about.traits.hashtags}
            onChange={(values) => setTraitList('hashtags', values)}
            placeholder="#новый_тег"
          />
        </div>
      </GlassCard>

      {/* Платформы */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Ссылки на платформы</h2>
        <p className="mb-5 text-sm text-mist">
          Названия платформ фиксированы, ссылки можно менять.
        </p>
        <div className="space-y-3">
          {draft.socials.map((social) => (
            <div
              key={social.id}
              className="grid gap-2 sm:grid-cols-[140px_1fr] sm:items-center"
            >
              <span className="text-sm font-semibold text-ink">{social.name}</span>
              <input
                value={social.url}
                onChange={(event) => updateSocial(social.id, event.target.value)}
                placeholder="https://..."
                aria-label={`Ссылка ${social.name}`}
                className={inputClass}
              />
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Расписание */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Расписание стримов</h2>
        <p className="mb-5 text-sm text-mist">
          Для выходного дня выберите статус «Офлайн» — карточка будет стилизована соответствующим образом.
        </p>
        <div className="space-y-3">
          {draft.schedule.map((entry, index) => (
            <div
              key={entry.day}
              className="grid gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:grid-cols-[120px_90px_1fr_1fr_150px] sm:items-center"
            >
              <span className="text-sm font-semibold text-ink">{entry.day}</span>
              <input
                value={entry.time}
                onChange={(event) => updateSchedule(index, { time: event.target.value })}
                placeholder="19:00"
                aria-label={`Время: ${entry.day}`}
                className={inputClass}
              />
              <input
                value={entry.title}
                onChange={(event) => updateSchedule(index, { title: event.target.value })}
                placeholder="Название стрима"
                aria-label={`Стрим: ${entry.day}`}
                className={inputClass}
              />
              <input
                value={entry.game}
                onChange={(event) => updateSchedule(index, { game: event.target.value })}
                placeholder="Игра / категория"
                aria-label={`Игра: ${entry.day}`}
                className={inputClass}
              />
              <select
                value={entry.status}
                onChange={(event) =>
                  updateSchedule(index, {
                    status: event.target.value as StreamEntry['status'],
                  })
                }
                aria-label={`Статус: ${entry.day}`}
                className={inputClass}
              >
                <option value="planned">Запланировано</option>
                <option value="offline">Офлайн / выходной</option>
              </select>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Контакты */}
      <GlassCard>
        <h2 className="mb-5 text-xl font-bold text-white">Контакты</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Email для сотрудничества</span>
            <input
              type="email"
              value={draft.contacts.email}
              onChange={(event) => setContactField('email', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Тег / имя менеджера</span>
            <input
              value={draft.contacts.managerTag}
              onChange={(event) => setContactField('managerTag', event.target.value)}
              className={inputClass}
            />
          </label>
        </div>
      </GlassCard>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={saveButtonClass}>
          <Save className="h-4 w-4" />
          {saving ? 'Сохранение…' : 'Сохранить изменения'}
        </button>
      </div>
    </form>
  );
}
