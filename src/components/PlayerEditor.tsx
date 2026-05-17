import { Plus, Trash2 } from 'lucide-react';
import type { CashPlayer, GameMode, TournamentPlayer } from '../types';

interface PlayerEditorProps {
  mode: GameMode;
  cashPlayers: CashPlayer[];
  tournamentPlayers: TournamentPlayer[];
  onCashChange: (players: CashPlayer[]) => void;
  onTournamentChange: (players: TournamentPlayer[]) => void;
}

export function PlayerEditor({
  mode,
  cashPlayers,
  tournamentPlayers,
  onCashChange,
  onTournamentChange,
}: PlayerEditorProps) {
  const addPlayer = () => {
    const id = crypto.randomUUID();
    if (mode === 'cash') {
      onCashChange([...cashPlayers, { id, name: `Игрок ${cashPlayers.length + 1}`, entries: 1, finalStack: 0 }]);
      return;
    }
    onTournamentChange([
      ...tournamentPlayers,
      { id, name: `Игрок ${tournamentPlayers.length + 1}`, entries: 1, place: '' },
    ]);
  };

  const removePlayer = (id: string) => {
    if (mode === 'cash') onCashChange(cashPlayers.filter((player) => player.id !== id));
    else onTournamentChange(tournamentPlayers.filter((player) => player.id !== id));
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-950">Игроки</h2>
        <button
          type="button"
          onClick={addPlayer}
          className="inline-flex items-center gap-2 rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus size={16} />
          Добавить
        </button>
      </div>

      <div className="space-y-3">
        {mode === 'cash'
          ? cashPlayers.map((player) => (
              <div
                key={player.id}
                className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_120px_150px_40px]"
              >
                <TextInput
                  label="Имя"
                  value={player.name}
                  onChange={(name) =>
                    onCashChange(cashPlayers.map((item) => (item.id === player.id ? { ...item, name } : item)))
                  }
                />
                <NumberInput
                  label="Входы"
                  value={player.entries}
                  min={0}
                  onChange={(entries) =>
                    onCashChange(
                      cashPlayers.map((item) =>
                        item.id === player.id ? { ...item, entries: Number(entries) } : item,
                      ),
                    )
                  }
                />
                <NumberInput
                  label="Финальный стек"
                  value={player.finalStack}
                  min={0}
                  onChange={(finalStack) =>
                    onCashChange(
                      cashPlayers.map((item) =>
                        item.id === player.id ? { ...item, finalStack: Number(finalStack) } : item,
                      ),
                    )
                  }
                />
                <DeleteButton onClick={() => removePlayer(player.id)} />
              </div>
            ))
          : tournamentPlayers.map((player) => (
              <div
                key={player.id}
                className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_120px_120px_40px]"
              >
                <TextInput
                  label="Имя"
                  value={player.name}
                  onChange={(name) =>
                    onTournamentChange(
                      tournamentPlayers.map((item) => (item.id === player.id ? { ...item, name } : item)),
                    )
                  }
                />
                <NumberInput
                  label="Входы"
                  value={player.entries}
                  min={0}
                  onChange={(entries) =>
                    onTournamentChange(
                      tournamentPlayers.map((item) =>
                        item.id === player.id ? { ...item, entries: Number(entries) } : item,
                      ),
                    )
                  }
                />
                <NumberInput
                  label="Место"
                  value={player.place}
                  min={1}
                  allowEmpty
                  onChange={(place) =>
                    onTournamentChange(
                      tournamentPlayers.map((item) => (item.id === player.id ? { ...item, place } : item)),
                    )
                  }
                />
                <DeleteButton onClick={() => removePlayer(player.id)} />
              </div>
            ))}
      </div>
    </section>
  );
}

interface TextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function TextInput({ label, value, onChange }: TextInputProps) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-slate-950"
      />
    </label>
  );
}

interface NumberInputProps {
  label: string;
  value: number | '';
  min?: number;
  allowEmpty?: boolean;
  onChange: (value: number | '') => void;
}

function NumberInput({ label, value, min, allowEmpty, onChange }: NumberInputProps) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(event) => {
          if (allowEmpty && event.target.value === '') onChange('');
          else onChange(Number(event.target.value));
        }}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-slate-950"
      />
    </label>
  );
}

function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Удалить игрока"
      title="Удалить игрока"
      className="mt-6 flex h-10 w-10 items-center justify-center rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50"
    >
      <Trash2 size={18} />
    </button>
  );
}
