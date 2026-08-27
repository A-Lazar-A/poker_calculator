import type { GameMode } from '../types';

interface ModeToggleProps {
  mode: GameMode;
  onChange: (mode: GameMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-200 p-1">
      {[
        ['cash', 'Кэш'] as const,
        ['tournament', 'Турнир'] as const,
        ['equity', 'Equity'] as const,
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`min-h-11 rounded-md px-4 py-2 text-sm font-semibold transition ${
            mode === value
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
