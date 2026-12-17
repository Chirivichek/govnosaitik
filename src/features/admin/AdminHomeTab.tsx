import type { Dispatch, SetStateAction } from 'react';
import { FlaskConical, Radio, Youtube } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type {
  TwitchSettings,
  VTuberConfig,
  YoutubeSettings,
} from '../../data/vtuberConfig';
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

  const updateTwitch = (patch: Partial<TwitchSettings>) => {
    setDraft((current) => ({
      ...current,
      twitch: {
        ...(current.twitch ?? { channel: '' }),
        ...patch,
      },
    }));
  };

  const forceLiveTest = draft.twitch?.forceLiveTest ?? false;

  const updateYoutube = (patch: Partial<YoutubeSettings>) => {
    setDraft((current) => ({
      ...current,
      youtube: {
        ...(current.youtube ?? { mainChannel: '', shortsChannel: '' }),
        ...patch,
      },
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
            <span className={labelClass}>Медиа персонажа (PNG/WebP/GIF или WebM/MP4)</span>
            <input
              value={draft.profile.artImage}
              onChange={(event) => setProfileField('artImage', event.target.value)}
              placeholder="/art/hero.png"
              className={inputClass}
            />
          </label>
        </div>
      </GlassCard>

      {/* Twitch и прямой эфир */}
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="mb-2 flex items-center gap-2 text-xl font-bold text-white">
              <Radio className="h-5 w-5 text-rose-400" />
              Twitch и прямой эфир
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-mist">
              Канал используется для встроенного плеера, чата и проверки статуса
              LIVE. Если канал не указан, будет использован Twitch из плитки
              соцсетей.
            </p>
          </div>
          <span
            className={[
              'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold',
              forceLiveTest
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200 shadow-[0_0_24px_-8px_rgba(244,63,94,0.9)]'
                : 'border-white/10 bg-white/[0.04] text-mist',
            ].join(' ')}
          >
            <span
              className={[
                'h-2 w-2 rounded-full',
                forceLiveTest ? 'animate-pulse bg-rose-400' : 'bg-mist/60',
              ].join(' ')}
            />
            {forceLiveTest ? 'LIVE включён' : 'LIVE выключен'}
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Канал Twitch</span>
            <input
              value={draft.twitch?.channel ?? ''}
              onChange={(event) => updateTwitch({ channel: event.target.value })}
              placeholder="neromorwolfy"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Только логин канала, без https://www.twitch.tv/
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Текст LIVE-оповещения</span>
            <input
              value={draft.twitch?.liveAnnouncement ?? ''}
              onChange={(event) => updateTwitch({ liveAnnouncement: event.target.value })}
              placeholder="ЭФИР НАЧАЛСЯ! Залетаем на огонёк!"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Показывается в неоновом баннере под навбаром.
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Цель по фолловерам</span>
            <input
              type="number"
              min={0}
              step={100}
              value={draft.twitch?.followerGoal ?? 0}
              onChange={(event) =>
                updateTwitch({
                  followerGoal: Math.max(
                    0,
                    Math.floor(Number(event.target.value) || 0),
                  ),
                })
              }
              placeholder="5000"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Неоновая шкала в «Пульсе канала». Поставьте 0, чтобы скрыть цель.
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Подпись цели</span>
            <input
              value={draft.twitch?.followerGoalLabel ?? ''}
              onChange={(event) =>
                updateTwitch({ followerGoalLabel: event.target.value })
              }
              placeholder="Спешл-стрим на юбилей"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Показывается над прогресс-баром фолловеров.
            </span>
          </label>
        </div>

        <div
          className={[
            'mt-5 flex flex-col gap-4 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between',
            forceLiveTest
              ? 'border-rose-400/40 bg-rose-500/[0.08]'
              : 'border-white/10 bg-white/[0.03]',
          ].join(' ')}
        >
          <div className="flex items-start gap-3">
            <span
              className={[
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                forceLiveTest
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  : 'border-white/10 bg-white/[0.04] text-mist',
              ].join(' ')}
            >
              <FlaskConical className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-white">
                Тестовый режим LIVE (имитировать прямой эфир)
              </p>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-mist">
                Включает LIVE-бейдж, баннер, эффекты на главной и статус эфира
                без реального стрима. Не забудьте выключить после проверки.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={forceLiveTest}
            aria-label="Тестовый режим LIVE"
            onClick={() => updateTwitch({ forceLiveTest: !forceLiveTest })}
            className={[
              'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void-900',
              forceLiveTest
                ? 'border-rose-400/70 bg-rose-500/80 shadow-[0_0_24px_-4px_rgba(244,63,94,0.9)]'
                : 'border-white/15 bg-white/10',
            ].join(' ')}
          >
            <span
              className={[
                'inline-block h-5 w-5 rounded-full shadow-sm transition-transform duration-300',
                forceLiveTest ? 'translate-x-5 bg-white' : 'translate-x-0 bg-mist',
              ].join(' ')}
            />
          </button>
        </div>
      </GlassCard>

      {/* YouTube: основной канал и канал Shorts */}
      <GlassCard>
        <h2 className="mb-2 flex items-center gap-2 text-xl font-bold text-white">
          <Youtube className="h-5 w-5 text-rose-400" />
          YouTube-каналы
        </h2>
        <p className="mb-5 max-w-2xl text-sm leading-relaxed text-mist">
          Аналитика на странице «Аналитика» (/analytics) собирает оба канала: основной (каверы и
          длинные видео, витрина 16:9) и отдельный канал Shorts (вертикальные
          ролики 9:16). Укажите handle с «@», полную ссылку на канал или его
          channel id (UC…). Без YOUTUBE_API_KEY в Worker-е статистика не
          подгрузится — покажутся заглушки.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Основной канал (каверы и видео)</span>
            <input
              value={draft.youtube?.mainChannel ?? ''}
              onChange={(event) => updateYoutube({ mainChannel: event.target.value })}
              placeholder="@neromorgaming517"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Длинные видео и каверы — крупная витрина 16:9 на /analytics.
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Канал Shorts</span>
            <input
              value={draft.youtube?.shortsChannel ?? ''}
              onChange={(event) => updateYoutube({ shortsChannel: event.target.value })}
              placeholder="@channelshorts"
              className={inputClass}
            />
            <span className="mt-1.5 block text-xs text-mist/60">
              Отдельный канал с короткими вертикальными роликами. Пусто — блок
              Shorts не показывается.
            </span>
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
