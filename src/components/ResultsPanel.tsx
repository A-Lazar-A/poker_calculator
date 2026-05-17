import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { CashCalculation, GameMode, TournamentCalculation, Transfer } from '../types';

interface ResultsPanelProps {
  mode: GameMode;
  cashResult: CashCalculation;
  tournamentResult: TournamentCalculation;
}

export function ResultsPanel({ mode, cashResult, tournamentResult }: ResultsPanelProps) {
  const errors = mode === 'cash' ? cashResult.errors : tournamentResult.errors;
  const transfers = mode === 'cash' ? cashResult.transfers : tournamentResult.transfers;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-950">Итоги</h2>
        {errors.length === 0 ? (
          <span className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
            <CheckCircle2 size={16} />
            Баланс сходится
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-md bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
            <AlertTriangle size={16} />
            Проверьте данные
          </span>
        )}
      </div>

      {errors.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      )}

      {mode === 'cash' ? <CashSummary result={cashResult} /> : <TournamentSummary result={tournamentResult} />}
      <Transfers transfers={transfers} />
    </section>
  );
}

function CashSummary({ result }: { result: CashCalculation }) {
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Внесено" value={result.totalPaidIn} />
        <Metric label="Стек в деньгах" value={result.totalStackValue} />
        <Metric label="Разница" value={result.balanceDifference} colored />
      </div>
      <ResultTable
        headers={['Игрок', 'Входы', 'Внесено', 'Стек', 'Итог']}
        rows={result.players.map((player) => [
          player.name,
          player.entries,
          player.paidIn.toFixed(2),
          player.stackValue.toFixed(2),
          player.balance.toFixed(2),
        ])}
      />
    </>
  );
}

function TournamentSummary({ result }: { result: TournamentCalculation }) {
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Призовой фонд" value={result.prizePool} />
        <Metric label="Призовые" value={result.totalPayouts} />
        <Metric label="Разница" value={result.payoutDifference} colored />
      </div>
      <ResultTable
        headers={['Игрок', 'Входы', 'Место', 'Внесено', 'Приз', 'Итог']}
        rows={result.players.map((player) => [
          player.name,
          player.entries,
          player.place || '-',
          player.paidIn.toFixed(2),
          player.prize.toFixed(2),
          player.balance.toFixed(2),
        ])}
      />
    </>
  );
}

function Metric({ label, value, colored }: { label: string; value: number; colored?: boolean }) {
  const color = colored && value !== 0 ? (value > 0 ? 'text-emerald-700' : 'text-rose-700') : 'text-slate-950';
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-sm font-medium text-slate-500">{label}</div>
      <div className={`text-xl font-bold ${color}`}>{value.toFixed(2)}</div>
    </div>
  );
}

function ResultTable({ headers, rows }: { headers: string[]; rows: Array<Array<string | number>> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            {headers.map((header) => (
              <th key={header} className="px-3 py-2 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-slate-100">
              {row.map((cell, cellIndex) => {
                const isBalance = cellIndex === row.length - 1;
                const value = Number(cell);
                const color = isBalance && value !== 0 ? (value > 0 ? 'text-emerald-700' : 'text-rose-700') : '';
                return (
                  <td key={`${rowIndex}-${cellIndex}`} className={`px-3 py-2 font-medium ${color}`}>
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Transfers({ transfers }: { transfers: Transfer[] }) {
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-base font-bold text-slate-950">Переводы</h3>
      {transfers.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Переводы не нужны.</p>
      ) : (
        <div className="space-y-2">
          {transfers.map((transfer, index) => (
            <div key={`${transfer.from}-${transfer.to}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
              <span className="font-semibold text-rose-700">{transfer.from}</span> платит{' '}
              <span className="font-semibold text-emerald-700">{transfer.to}</span>{' '}
              <span className="font-bold">{transfer.amount.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
