import { useState } from 'react';
import { Hash, Laugh } from 'lucide-react';
import type { WordCount } from '../../hooks/useChatAnalytics';

/**
 * «Облако слов и фирменных мемов»: две вкладки — топ слов (`top_words`)
 * и счётчик мемов (`meme_counts`) неоновыми плашками с прогресс-барами
 * относительно лидера. Презентационный компонент на props.
 */

type Tab = 'words' | 'memes';

const MAX_ROWS = 12;

function CountRows({ items, emptyText }: { items: WordCount[]; emptyText: string }) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-mist">{emptyText}</p>;
  }

  const max = Math.max(1, ...items.map((item) => item.count));
  const rows = items.slice(0, MAX_ROWS);

  return (
    <ul className="space-y-3">
      {rows.map((item, index) => (
        <li key={`${item.name}-${index}`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-sm font-semibold text-white">
              <span className="mr-2 font-mono text-[11px] text-neon-cyan">
                {String(index + 1).padStart(2, '0')}
              </span>
              {item.name}
            </span>
            <span className="shrink-0 font-mono text-xs font-bold text-neon-fuchsia">
              {item.count}
            </span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full border border-white/10 bg-void-950/80"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={item.count}
            aria-label={`${item.name}: ${item.count}`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-neon-violet via-neon-fuchsia to-neon-cyan shadow-[0_0_14px_-2px_rgba(232,121,249,0.85)] transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(3, (item.count / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ChatWordsMemes({
  topWords,
  memeCounts,
}: {
  topWords: WordCount[];
  memeCounts: WordCount[];
}) {
  const [tab, setTab] = useState<Tab>('words');

  const tabs: Array<{ id: Tab; label: string; icon: typeof Hash }> = [
    { id: 'words', label: 'Топ слов', icon: Hash },
    { id: 'memes', label: 'Мемы чата', icon: Laugh },
  ];

  return (
    <div>
      <div className="mb-5 flex gap-2" role="tablist" aria-label="Слова и мемы чата">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(id)}
              className={[
                'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-neon-violet/70 focus-visible:outline-none',
                isActive
                  ? 'border-neon-fuchsia/55 bg-neon-fuchsia/15 text-white shadow-[0_0_22px_-8px_rgba(232,121,249,0.9)]'
                  : 'border-white/10 bg-white/[0.04] text-mist hover:border-white/25 hover:text-white',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {tab === 'words' ? (
        <CountRows items={topWords} emptyText="Топ слов пока пуст." />
      ) : (
        <CountRows items={memeCounts} emptyText="Мемы пока не встречались — чат ещё молчит." />
      )}
    </div>
  );
}
