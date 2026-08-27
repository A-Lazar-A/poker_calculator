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
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-soft sm:p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-slate-950">Итоги</h2>
        {errors.length === 0 ? (
          <span className="inline-flex w-fit items-center gap-2 rounded-md bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
            <CheckCircle2 size={16} />
            Баланс сходится
          </span>
        ) : (
          <span className="inline-flex w-fit items-center gap-2 rounded-md bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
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
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <Metric label="Внесено" value={result.totalPaidIn} />
        <Metric label="Стек в деньгах" value={result.totalStackValue} />
        <Metric label="Разница" value={result.balanceDifference} colored wideOnMobile />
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
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
        <Metric label="Призовой фонд" value={result.prizePool} />
        <Metric label="Входы" value={result.entryFees} />
        <Metric label={`Платные ребаи · ${result.totalPaidRebuys}`} value={result.rebuyFees} />
        <Metric label={`Ребаи в фонд · бесплатных ${result.totalFreeRebuys}`} value={result.rebuyPrizeContribution} />
        <Metric label="Разница призов" value={result.payoutDifference} colored />
      </div>
      <ResultTable
        headers={['Игрок', 'Ребаи', 'Бесплатно', 'Платно', 'Место', 'Внесено', 'Приз', 'Итог']}
        rows={result.players.map((player) => [
          player.name,
          player.rebuys,
          player.freeRebuys,
          player.paidRebuys,
          player.place || '-',
          player.paidIn.toFixed(2),
          player.prize.toFixed(2),
          player.balance.toFixed(2),
        ])}
      />
    </>
  );
}

function Metric({
  label,
  value,
  colored,
  wideOnMobile,
}: {
  label: string;
  value: number;
  colored?: boolean;
  wideOnMobile?: boolean;
}) {
  const color = colored && value !== 0 ? (value > 0 ? 'text-emerald-700' : 'text-rose-700') : 'text-slate-950';
  return (
    <div className={`rounded-lg bg-slate-50 p-3 ${wideOnMobile ? 'col-span-2 sm:col-span-1' : ''}`}>
      <div className="text-sm font-medium text-slate-500">{label}</div>
      <div className={`break-words text-lg font-bold sm:text-xl ${color}`}>{value.toFixed(2)}</div>
    </div>
  );
}

function ResultTable({ headers, rows }: { headers: string[]; rows: Array<Array<string | number>> }) {
  return (
    <div>
      <div className="space-y-2 md:hidden">
        {rows.map((row, rowIndex) => {
          const balance = Number(row[row.length - 1]);
          const balanceColor = balance > 0 ? 'text-emerald-700' : balance < 0 ? 'text-rose-700' : 'text-slate-950';

          return (
            <div key={rowIndex} className="rounded-lg border border-slate-200 p-3">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0 font-bold text-slate-950">{row[0]}</div>
                <div className={`shrink-0 text-base font-black ${balanceColor}`}>{row[row.length - 1]}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {row.slice(1, -1).map((cell, index) => (
                  <div key={`${rowIndex}-${headers[index + 1]}`} className="rounded-md bg-slate-50 p-2">
                    <div className="text-xs font-semibold text-slate-500">{headers[index + 1]}</div>
                    <div className="mt-1 break-words font-semibold text-slate-900">{cell}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto md:block">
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
            <div
              key={`${transfer.from}-${transfer.to}-${index}`}
              className="flex flex-col gap-1 rounded-lg bg-slate-50 p-3 text-sm sm:block"
            >
              <span>
                <span className="font-semibold text-rose-700">{transfer.from}</span> платит{' '}
                <span className="font-semibold text-emerald-700">{transfer.to}</span>
              </span>
              <span className="text-base font-bold">{transfer.amount.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
