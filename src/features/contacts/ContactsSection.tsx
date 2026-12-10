import { Check, Copy, Mail, Send } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { useSiteContent } from '../../context/SiteContentContext';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';

export function ContactsSection() {
  const { contacts, socials } = useSiteContent().config;
  const { email, managerTag } = contacts;
  const telegram = socials.find((social) => social.id === 'telegram');
  const { copied, copy } = useCopyToClipboard();

  const handleCopy = async () => {
    await copy(email);
  };

  return (
    <section id="contacts" className="scroll-mt-28 py-24">
      <div className="mx-auto max-w-4xl px-4">
        <SectionHeading eyebrow="Давайте общаться" title="Связаться" accent="&" />

        <GlassCard className="text-center">
          <h3 className="text-2xl font-bold text-white">Сотрудничество и заказы</h3>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-mist">
            Ищете стримера для своего проекта, арт-студию для коллаборации или команду для
            запуска канала? Отправляйте коммерческое предложение — отвечаем в течение 24 часов.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={`mailto:${email}`}
              onClick={handleCopy}
              className="inline-flex items-center gap-3 rounded-xl border border-neon-cyan/50 bg-neon-cyan/10 px-6 py-3 font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/20"
            >
              <Mail className="h-5 w-5" />
              {email}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-xl border border-neon-violet/50 bg-neon-violet/10 px-5 py-3 font-semibold text-neon-fuchsia transition-all hover:bg-neon-violet/20"
            >
              {copied ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
              {copied ? 'Email скопирован!' : 'Копировать email'}
            </button>
          </div>

          <p className="mt-6 text-sm text-mist">
            Менеджер проекта: <span className="font-semibold text-ink">{managerTag}</span>
          </p>

          <a
            href={telegram?.url ?? `mailto:${email}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-neon-cyan transition-colors hover:text-neon-fuchsia"
          >
            <Send className="h-4 w-4" />
            Или напишите через Telegram
          </a>
        </GlassCard>
      </div>
    </section>
  );
}
