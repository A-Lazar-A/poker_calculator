import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ModeToggle } from './components/ModeToggle';
import { PlayerEditor } from './components/PlayerEditor';
import { ResultsPanel } from './components/ResultsPanel';
import { SessionManager } from './components/SessionManager';
import { calculateCashGame, calculateTournament } from './lib/calculations';
import {
  clearCurrentSession,
  deleteSession,
  loadCurrentSession,
  loadSavedSessions,
  saveCurrentSession,
  saveSession,
} from './lib/storage';
import type {
  CashPlayer,
  CashSettings,
  GameMode,
  PayoutRule,
  PokerSession,
  TournamentPlayer,
  TournamentSettings,
} from './types';

const createId = () => crypto.randomUUID();

const defaultCashPlayers = (): CashPlayer[] => [
  { id: createId(), name: 'Игрок A', entries: 1, finalStack: 4000 },
  { id: createId(), name: 'Игрок B', entries: 1, finalStack: 1000 },
];

const defaultTournamentPlayers = (): TournamentPlayer[] => [
  { id: createId(), name: 'Игрок A', entries: 1, place: 1 },
  { id: createId(), name: 'Игрок B', entries: 1, place: 2 },
  { id: createId(), name: 'Игрок C', entries: 1, place: '' },
];

const defaultPayouts = (): PayoutRule[] => [
  { id: createId(), place: 1, value: 70 },
  { id: createId(), place: 2, value: 30 },
];

function createDefaultSession(): PokerSession {
  return {
    id: createId(),
    savedAt: new Date().toISOString(),
    mode: 'cash',
    cashSettings: {
      sessionName: 'Домашняя кэш-игра',
      chipsPerMoney: 5,
      buyInAmount: 500,
    },
    tournamentSettings: {
      sessionName: 'Домашний турнир',
      buyInAmount: 500,
      payoutMode: 'percent',
    },
    cashPlayers: defaultCashPlayers(),
    tournamentPlayers: defaultTournamentPlayers(),
    payouts: defaultPayouts(),
  };
}

export default function App() {
  const [session, setSession] = useState<PokerSession>(() => loadCurrentSession() ?? createDefaultSession());
  const [savedSessions, setSavedSessions] = useState<PokerSession[]>(() => loadSavedSessions());
  const [importError, setImportError] = useState('');

  useEffect(() => {
    saveCurrentSession(session);
  }, [session]);

  const cashResult = useMemo(
    () => calculateCashGame(session.cashSettings, session.cashPlayers),
    [session.cashSettings, session.cashPlayers],
  );
  const tournamentResult = useMemo(
    () => calculateTournament(session.tournamentSettings, session.tournamentPlayers, session.payouts),
    [session.tournamentSettings, session.tournamentPlayers, session.payouts],
  );

  const updateSession = (patch: Partial<PokerSession>) => {
    setSession((current) => ({ ...current, ...patch }));
  };

  const handleSave = () => {
    const saved = { ...session, savedAt: new Date().toISOString() };
    setSession(saved);
    setSavedSessions(saveSession(saved));
  };

  const handleReset = () => {
    const next = createDefaultSession();
    clearCurrentSession();
    setImportError('');
    setSession(next);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeSessionName(session).replace(/\s+/g, '-').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PokerSession;
      if (!parsed.id || !parsed.cashSettings || !parsed.tournamentSettings) {
        throw new Error('invalid session');
      }
      setImportError('');
      setSession({ ...parsed, id: parsed.id || createId(), savedAt: new Date().toISOString() });
    } catch {
      setImportError('Не удалось импортировать JSON: файл не похож на сохраненную сессию.');
    }
  };

  return (
    <main className="min-h-screen bg-[#f3f6f4] px-3 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-5 flex flex-col justify-between gap-4 sm:mb-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 sm:text-sm">
              Poker Calculator
            </p>
            <h1 className="mt-2 text-2xl font-black leading-tight text-slate-950 sm:text-4xl">
              Итоги домашней игры
            </h1>
          </div>
          <div className="w-full lg:max-w-sm">
            <ModeToggle mode={session.mode} onChange={(mode) => updateSession({ mode })} />
          </div>
        </header>

        <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
          <aside className="space-y-5">
            <SettingsPanel
              mode={session.mode}
              cashSettings={session.cashSettings}
              tournamentSettings={session.tournamentSettings}
              payouts={session.payouts}
              onCashChange={(cashSettings) => updateSession({ cashSettings })}
              onTournamentChange={(tournamentSettings) => updateSession({ tournamentSettings })}
              onPayoutsChange={(payouts) => updateSession({ payouts })}
            />
            <SessionManager
              sessions={savedSessions}
              currentSession={session}
              onSave={handleSave}
              onLoad={setSession}
              onDelete={(id) => setSavedSessions(deleteSession(id))}
              onExport={handleExport}
              onImport={handleImport}
              onReset={handleReset}
            />
            {importError && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{importError}</div>}
          </aside>

          <div className="space-y-5">
            <PlayerEditor
              mode={session.mode}
              cashPlayers={session.cashPlayers}
              tournamentPlayers={session.tournamentPlayers}
              onCashChange={(cashPlayers) => updateSession({ cashPlayers })}
              onTournamentChange={(tournamentPlayers) => updateSession({ tournamentPlayers })}
            />
            <ResultsPanel mode={session.mode} cashResult={cashResult} tournamentResult={tournamentResult} />
          </div>
        </div>
      </div>
    </main>
  );
}

interface SettingsPanelProps {
  mode: GameMode;
  cashSettings: CashSettings;
  tournamentSettings: TournamentSettings;
  payouts: PayoutRule[];
  onCashChange: (settings: CashSettings) => void;
  onTournamentChange: (settings: TournamentSettings) => void;
  onPayoutsChange: (payouts: PayoutRule[]) => void;
}

function SettingsPanel({
  mode,
  cashSettings,
  tournamentSettings,
  payouts,
  onCashChange,
  onTournamentChange,
  onPayoutsChange,
}: SettingsPanelProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-soft sm:p-4">
      <h2 className="mb-4 text-lg font-bold text-slate-950">Настройки</h2>
      {mode === 'cash' ? (
        <div className="space-y-3">
          <TextInput
            label="Название сессии"
            value={cashSettings.sessionName}
            onChange={(sessionName) => onCashChange({ ...cashSettings, sessionName })}
          />
          <NumberInput
            label="Фишек за 1 деньги"
            value={cashSettings.chipsPerMoney}
            min={0.01}
            onChange={(chipsPerMoney) => onCashChange({ ...cashSettings, chipsPerMoney })}
          />
          <NumberInput
            label="Стоимость входа"
            value={cashSettings.buyInAmount}
            min={0}
            onChange={(buyInAmount) => onCashChange({ ...cashSettings, buyInAmount })}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <TextInput
            label="Название турнира"
            value={tournamentSettings.sessionName}
            onChange={(sessionName) => onTournamentChange({ ...tournamentSettings, sessionName })}
          />
          <NumberInput
            label="Стоимость входа"
            value={tournamentSettings.buyInAmount}
            min={0}
            onChange={(buyInAmount) => onTournamentChange({ ...tournamentSettings, buyInAmount })}
          />
          <label className="space-y-1 text-sm font-medium text-slate-600">
            <span>Призовые</span>
            <select
              value={tournamentSettings.payoutMode}
              onChange={(event) =>
                onTournamentChange({ ...tournamentSettings, payoutMode: event.target.value as 'percent' | 'amount' })
              }
              className="min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-950 outline-none focus:border-slate-950 sm:text-sm"
            >
              <option value="percent">Проценты</option>
              <option value="amount">Суммы</option>
            </select>
          </label>
          <PayoutEditor payouts={payouts} onChange={onPayoutsChange} />
        </div>
      )}
    </section>
  );
}

function PayoutEditor({ payouts, onChange }: { payouts: PayoutRule[]; onChange: (payouts: PayoutRule[]) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Места</span>
        <button
          type="button"
          onClick={() => onChange([...payouts, { id: createId(), place: payouts.length + 1, value: 0 }])}
          aria-label="Добавить призовое место"
          title="Добавить призовое место"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          <Plus size={16} />
        </button>
      </div>
      {payouts.map((payout) => (
        <div key={payout.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] gap-2">
          <NumberInput
            label="Место"
            value={payout.place}
            min={1}
            onChange={(place) => onChange(payouts.map((item) => (item.id === payout.id ? { ...item, place } : item)))}
          />
          <NumberInput
            label="Значение"
            value={payout.value}
            min={0}
            onChange={(value) => onChange(payouts.map((item) => (item.id === payout.id ? { ...item, value } : item)))}
          />
          <button
            type="button"
            onClick={() => onChange(payouts.filter((item) => item.id !== payout.id))}
            aria-label="Удалить призовое место"
            title="Удалить призовое место"
            className="mt-6 flex h-11 w-10 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-950 outline-none focus:border-slate-950 sm:text-sm"
      />
    </label>
  );
}

function NumberInput({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-950 outline-none focus:border-slate-950 sm:text-sm"
      />
    </label>
  );
}

function activeSessionName(session: PokerSession): string {
  return session.mode === 'cash' ? session.cashSettings.sessionName : session.tournamentSettings.sessionName;
}
