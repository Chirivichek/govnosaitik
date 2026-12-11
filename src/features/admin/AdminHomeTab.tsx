import type { Dispatch, SetStateAction } from 'react';
import { GlassCard } from '../../components/GlassCard';
import type { VTuberConfig } from '../../data/vtuberConfig';
import { inputClass, labelClass } from './formStyles';
import { TagEditor } from './TagEditor';
import { TextListEditor } from './TextListEditor';

interface AdminHomeTabProps {
  draft: VTuberConfig;
  setDraft: Dispatch<SetStateAction<VTuberConfig>>;
}

export function AdminHomeTab({ draft, setDraft }: AdminHomeTabProps) {
  const setProfileField = (field: keyof VTuberConfig['profile'], value: string) => {
    setDraft((current) => ({
      ...current,
      profile: { ...current.profile, [field]: value } as VTuberConfig['profile'],
    }));
  };

  const setTraitText = (
    field: 'debutDate' | 'birthday' | 'height' | 'fanName',
    value: string,
  ) => {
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

  return (
    <div className="space-y-8">
      {/* Профиль */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Профиль</h2>
        <p className="mb-5 text-sm text-mist">
          Основные данные персонажа и изображения. Файлы лежат в{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-neon-cyan">public/art</code>,
          путь начинается с <code className="text-neon-cyan">/art/</code>.
        </p>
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

      {/* Контакты */}
      <GlassCard>
        <h2 className="mb-2 text-xl font-bold text-white">Контакты для сотрудничества</h2>
        <p className="mb-5 text-sm text-mist">
          Данные сохраняются в общем конфиге и пригодятся для футера или будущих страниц.
        </p>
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
    </div>
  );
}
