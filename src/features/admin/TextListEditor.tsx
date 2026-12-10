import { Plus, Trash2 } from 'lucide-react';
import { inputClass, subtleButtonClass } from './formStyles';

interface TextListEditorProps {
  values: string[];
  onChange: (values: string[]) => void;
  addLabel: string;
  placeholder: string;
  rows?: number;
}

/** Редактор списка текстов (абзацы лора, факты): добавление и удаление строк. */
export function TextListEditor({
  values,
  onChange,
  addLabel,
  placeholder,
  rows = 3,
}: TextListEditorProps) {
  return (
    <div className="space-y-3">
      {values.length === 0 && (
        <p className="text-sm text-mist/70">Список пуст — добавьте первый элемент.</p>
      )}

      {values.map((value, index) => (
        <div key={index} className="flex items-start gap-2">
          <textarea
            value={value}
            onChange={(event) =>
              onChange(
                values.map((item, itemIndex) =>
                  itemIndex === index ? event.target.value : item,
                ),
              )
            }
            rows={rows}
            placeholder={placeholder}
            className={`${inputClass} resize-y leading-relaxed`}
          />
          <button
            type="button"
            onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            className="mt-1 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-mist transition-colors hover:border-rose-400/50 hover:text-rose-300"
            aria-label="Удалить"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <button type="button" onClick={() => onChange([...values, ''])} className={subtleButtonClass}>
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
    </div>
  );
}
