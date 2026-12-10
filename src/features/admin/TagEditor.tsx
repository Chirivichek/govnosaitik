import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { inputClass, subtleButtonClass } from './formStyles';

interface TagEditorProps {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  emptyText?: string;
}

/** Редактор списка тегов: добавление через input/Enter, удаление по крестику. */
export function TagEditor({
  values,
  onChange,
  placeholder = 'Добавить...',
  emptyText = 'Пока пусто',
}: TagEditorProps) {
  const [input, setInput] = useState('');

  const add = () => {
    const next = input.trim();
    if (!next || values.includes(next)) return;
    onChange([...values, next]);
    setInput('');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {values.length === 0 && <span className="text-sm text-mist/70">{emptyText}</span>}
        {values.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-full border border-neon-violet/40 bg-neon-violet/10 py-1 pr-1.5 pl-3 text-sm text-neon-fuchsia"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(values.filter((item) => item !== tag))}
              className="rounded-full p-0.5 text-mist transition-colors hover:text-white"
              aria-label={`Удалить ${tag}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className={inputClass}
        />
        <button type="button" onClick={add} className={subtleButtonClass}>
          <Plus className="h-4 w-4" />
          Добавить
        </button>
      </div>
    </div>
  );
}
