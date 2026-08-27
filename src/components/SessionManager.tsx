import { Download, FolderOpen, Save, Trash2, Upload } from 'lucide-react';
import type { PokerSession } from '../types';

interface SessionManagerProps {
  sessions: PokerSession[];
  currentSession: PokerSession;
  onSave: () => void;
  onLoad: (session: PokerSession) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}

export function SessionManager({
  sessions,
  currentSession,
  onSave,
  onLoad,
  onDelete,
  onExport,
  onImport,
  onReset,
}: SessionManagerProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-soft sm:p-4">
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={onSave}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Save size={16} />
          Сохранить
        </button>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download size={16} />
          JSON
        </button>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <Upload size={16} />
          Импорт
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImport(file);
              event.target.value = '';
            }}
          />
        </label>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
        >
          <Trash2 size={16} />
          Сброс
        </button>
      </div>

      <h2 className="mb-2 text-lg font-bold text-slate-950">Сохраненные сессии</h2>
      {sessions.length === 0 ? (
        <p className="text-sm text-slate-500">Пока нет сохраненных сессий.</p>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                currentSession.id === session.id ? 'border-slate-950 bg-slate-50' : 'border-slate-200'
              }`}
            >
              <div className="min-w-0">
                <div className="break-words font-semibold text-slate-950">
                  {session.mode === 'cash'
                    ? session.cashSettings.sessionName
                    : session.mode === 'tournament'
                      ? session.tournamentSettings.sessionName
                      : 'Equity калькулятор'}
                </div>
                <div className="text-xs text-slate-500">
                  {session.mode === 'cash' ? 'Кэш' : session.mode === 'tournament' ? 'Турнир' : 'Equity'} ·{' '}
                  {new Date(session.savedAt).toLocaleString('ru-RU')}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-1">
                <button
                  type="button"
                  onClick={() => onLoad(session)}
                  aria-label="Загрузить сессию"
                  title="Загрузить сессию"
                  className="flex h-10 min-w-0 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-white sm:w-10"
                >
                  <FolderOpen size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(session.id)}
                  aria-label="Удалить сессию"
                  title="Удалить сессию"
                  className="flex h-10 min-w-0 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 sm:w-10"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
