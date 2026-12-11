import { Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import type { SocialIconType, SocialLink } from '../../data/vtuberConfig';
import { socialIconOptions, socialIcons } from '../../lib/socialIcons';
import { inputClass, labelClass, subtleButtonClass } from './formStyles';

interface AdminSocialsTabProps {
  socials: SocialLink[];
  onChange: (socials: SocialLink[]) => void;
}

export function AdminSocialsTab({ socials, onChange }: AdminSocialsTabProps) {
  const updateSocial = (id: string, patch: Partial<SocialLink>) => {
    onChange(
      socials.map((social) => (social.id === id ? { ...social, ...patch } : social)),
    );
  };

  const addSocial = () => {
    onChange([
      ...socials,
      {
        id: `social-${crypto.randomUUID()}`,
        name: 'Новая платформа',
        url: 'https://',
        description: '',
        color: '#8b5cf6',
        icon: 'globe',
      },
    ]);
  };

  const removeSocial = (social: SocialLink) => {
    if (!window.confirm(`Удалить плитку «${social.name || 'Без названия'}»?`)) return;
    onChange(socials.filter((item) => item.id !== social.id));
  };

  return (
    <div className="space-y-8">
      <GlassCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Плитки соцсетей</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              Настройте название, ссылку, иконку, фирменный цвет и описание контента.
              Плитки с этим описанием выводятся на странице «Соцсети».
            </p>
          </div>

          <button type="button" onClick={addSocial} className={subtleButtonClass}>
            <Plus className="h-4 w-4" />
            Добавить платформу
          </button>
        </div>
      </GlassCard>

      {socials.length === 0 ? (
        <GlassCard className="text-center">
          <h3 className="text-lg font-bold text-white">Плиток пока нет</h3>
          <p className="mt-2 text-sm text-mist">
            Нажмите «Добавить платформу», чтобы создать первую плитку.
          </p>
        </GlassCard>
      ) : (
        socials.map((social) => {
          const Icon = socialIcons[social.icon] ?? socialIcons.globe;
          const iconLabel =
            socialIconOptions.find((option) => option.value === social.icon)?.label ??
            'Другая платформа';

          return (
            <GlassCard key={social.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-xl border"
                    style={{
                      color: social.color,
                      borderColor: `${social.color}55`,
                      backgroundColor: `${social.color}14`,
                    }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white">
                      {social.name || 'Без названия'}
                    </h3>
                    <p className="text-xs text-mist">{iconLabel}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeSocial(social)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Удалить плитку
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>Название платформы</span>
                  <input
                    value={social.name}
                    onChange={(event) =>
                      updateSocial(social.id, { name: event.target.value })
                    }
                    className={inputClass}
                    placeholder="Например, Twitch"
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Ссылка</span>
                  <input
                    value={social.url}
                    onChange={(event) =>
                      updateSocial(social.id, { url: event.target.value })
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Иконка</span>
                  <select
                    value={social.icon}
                    onChange={(event) =>
                      updateSocial(social.id, {
                        icon: event.target.value as SocialIconType,
                      })
                    }
                    className={inputClass}
                  >
                    {socialIconOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>Фирменный цвет</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={social.color}
                      onChange={(event) =>
                        updateSocial(social.id, { color: event.target.value })
                      }
                      className="h-10 w-16 cursor-pointer rounded-xl border border-white/10 bg-void-900/70 p-1"
                    />
                    <span className="text-sm font-medium text-mist">{social.color}</span>
                  </div>
                </label>

                <label className="block sm:col-span-2">
                  <span className={labelClass}>Описание контента</span>
                  <textarea
                    value={social.description}
                    onChange={(event) =>
                      updateSocial(social.id, { description: event.target.value })
                    }
                    rows={3}
                    className={`${inputClass} resize-y leading-relaxed`}
                    placeholder="Что выходит на этой платформе: эфиры, нарезки, анонсы..."
                  />
                </label>
              </div>
            </GlassCard>
          );
        })
      )}
    </div>
  );
}
