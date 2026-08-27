import { useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { FULL_DECK, parseCards, type EquityCalculation } from '../lib/equity';
import type { EquitySettings } from '../types';

interface EquityCalculatorProps {
  settings: EquitySettings;
  result: EquityCalculation;
  onChange: (settings: EquitySettings) => void;
}

export function EquityCalculator({ settings, result, onChange }: EquityCalculatorProps) {
  const decisionColor = result.isProfitableCall ? 'text-emerald-700' : 'text-rose-700';

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-soft sm:p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-slate-950">Equity и шанс банка</h2>
        {result.errors.length === 0 ? (
          <span className="inline-flex w-fit items-center gap-2 rounded-md bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
            <CheckCircle2 size={16} />
            Данные корректны
          </span>
        ) : (
          <span className="inline-flex w-fit items-center gap-2 rounded-md bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
            <AlertTriangle size={16} />
            Проверьте карты
          </span>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,460px)_1fr]">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200 p-1">
            <button
              type="button"
              onClick={() => onChange({ ...settings, equityMode: 'cards' })}
              className={`min-h-11 rounded-md px-3 py-2 text-sm font-semibold ${
                settings.equityMode === 'cards' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              Карты
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...settings, equityMode: 'outs' })}
              className={`min-h-11 rounded-md px-3 py-2 text-sm font-semibold ${
                settings.equityMode === 'outs' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              Ауты
            </button>
          </div>

          {settings.equityMode === 'cards' ? (
            <CardPicker settings={settings} onChange={onChange} />
          ) : (
            <OutsInput settings={settings} onChange={onChange} />
          )}

          <div className="grid grid-cols-2 gap-2">
            <NumberInput
              label="Банк"
              value={settings.potSize}
              min={0}
              onChange={(potSize) => onChange({ ...settings, potSize })}
            />
            <NumberInput
              label="Колл"
              value={settings.callAmount}
              min={0}
              onChange={(callAmount) => onChange({ ...settings, callAmount })}
            />
          </div>
          {settings.equityMode === 'cards' && (
            <NumberInput
              label="Симуляций"
              value={settings.simulations}
              min={1000}
              onChange={(simulations) => onChange({ ...settings, simulations })}
            />
          )}
        </div>

        <div>
          {result.errors.length > 0 && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {result.errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          )}

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric
              label={settings.equityMode === 'outs' ? 'Шанс закрыться' : 'Equity героя'}
              value={`${result.heroEquity.toFixed(2)}%`}
              highlight="good"
            />
            <Metric label="Нужно для колла" value={`${result.requiredEquity.toFixed(2)}%`} />
            <Metric
              label="Шанс банка"
              value={result.potOddsRatio === null ? '-' : `${result.potOddsRatio.toFixed(2)}:1`}
            />
            <Metric
              label="EV колла"
              value={result.expectedValue.toFixed(2)}
              highlight={result.expectedValue >= 0 ? 'good' : 'bad'}
            />
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <div className={`text-xl font-black ${decisionColor}`}>
              {result.isProfitableCall ? 'Колл математически выгоден' : 'Колл математически невыгоден'}
            </div>
            <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              <Stat label="Метод" value={methodLabel(result)} />
              {settings.equityMode === 'cards' ? (
                <>
                  <Stat label="Раздач" value={result.totalRuns.toString()} />
                  <Stat label="Побед героя" value={result.heroWins.toString()} />
                  <Stat label="Побед оппонента" value={result.opponentWins.toString()} />
                  <Stat label="Дележек" value={result.ties.toString()} />
                  <Stat label="Оппонент" value={result.opponentIsRandom ? 'Случайная рука' : 'Известные карты'} />
                  <OutCards label="Ауты героя" count={result.heroOuts} cards={result.heroOutCards} />
                  <OutCards label="Ауты оппонента" count={result.opponentOuts} cards={result.opponentOutCards} />
                </>
              ) : (
                <>
                  <Stat label="Аутов" value={settings.outs.toString()} />
                  <Stat label="Карт впереди" value={settings.cardsToCome.toString()} />
                </>
              )}
              <Stat label="Equity оппонента" value={`${result.opponentEquity.toFixed(2)}%`} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type CardTarget = 'heroCards' | 'opponentCards' | 'boardCards';

const TARGETS: Array<{ key: CardTarget; label: string; limit: number; emptyText: string }> = [
  { key: 'heroCards', label: 'Герой', limit: 2, emptyText: 'выберите 2 карты' },
  { key: 'opponentCards', label: 'Оппонент', limit: 2, emptyText: 'можно оставить пустым' },
  { key: 'boardCards', label: 'Борд', limit: 5, emptyText: '0-5 карт' },
];

type EquityInputProps = Pick<EquityCalculatorProps, 'settings' | 'onChange'>;

function CardPicker({ settings, onChange }: EquityInputProps) {
  const [target, setTarget] = useState<CardTarget>('heroCards');
  const selectedCards = {
    heroCards: parseCards(settings.heroCards),
    opponentCards: parseCards(settings.opponentCards),
    boardCards: parseCards(settings.boardCards),
  };
  const allSelected = new Set([...selectedCards.heroCards, ...selectedCards.opponentCards, ...selectedCards.boardCards]);

  const addCard = (card: string) => {
    if (allSelected.has(card)) return;
    const current = selectedCards[target];
    const targetConfig = TARGETS.find((item) => item.key === target)!;
    if (current.length >= targetConfig.limit) return;
    onChange({ ...settings, [target]: [...current, card].join(' ') });
  };

  const removeCard = (field: CardTarget, card: string) => {
    onChange({
      ...settings,
      [field]: selectedCards[field].filter((item) => item !== card).join(' '),
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-2">
        {TARGETS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTarget(item.key)}
            className={`rounded-lg border p-3 text-left ${
              target === item.key ? 'border-slate-950 bg-slate-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-950">{item.label}</span>
              <span className="text-xs font-semibold text-slate-500">
                {selectedCards[item.key].length}/{item.limit}
              </span>
            </div>
            <div className="flex min-h-8 flex-wrap gap-1">
              {selectedCards[item.key].length === 0 ? (
                <span className="text-sm text-slate-500">{item.emptyText}</span>
              ) : (
                selectedCards[item.key].map((card) => (
                  <span
                    key={card}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-bold ${cardColor(card, true)}`}
                  >
                    {formatCard(card)}
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Убрать ${formatCard(card)}`}
                      className="rounded p-0.5"
                      onClick={(event) => {
                        event.stopPropagation();
                        removeCard(item.key, card);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') removeCard(item.key, card);
                      }}
                    >
                      <X size={12} />
                    </span>
                  </span>
                ))
              )}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
        {FULL_DECK.map((card) => {
          const disabled = allSelected.has(card);
          return (
            <button
              key={card}
              type="button"
              disabled={disabled}
              onClick={() => addCard(card)}
              className={`min-h-10 rounded-md border text-sm font-black transition ${
                disabled
                  ? 'border-slate-200 bg-slate-100 text-slate-300'
                  : `${cardColor(card, false)} hover:border-slate-950`
              }`}
            >
              {formatCard(card)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function OutsInput({ settings, onChange }: EquityInputProps) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <NumberInput
        label="Количество аутов"
        value={settings.outs}
        min={0}
        onChange={(outs) => onChange({ ...settings, outs })}
      />
      <label className="space-y-1 text-sm font-medium text-slate-600">
        <span>Карт впереди</span>
        <select
          value={settings.cardsToCome}
          onChange={(event) => onChange({ ...settings, cardsToCome: Number(event.target.value) as 1 | 2 })}
          className="min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-950 outline-none focus:border-slate-950 sm:text-sm"
        >
          <option value={2}>2 карты: терн и ривер</option>
          <option value={1}>1 карта: только ривер</option>
        </select>
      </label>
    </div>
  );
}

function Metric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: 'good' | 'bad';
}) {
  const color = highlight === 'good' ? 'text-emerald-700' : highlight === 'bad' ? 'text-rose-700' : 'text-slate-950';
  return (
    <div className="flex h-full min-h-24 flex-col justify-between rounded-lg bg-slate-50 p-3">
      <div className="text-xs font-semibold text-slate-500 sm:text-sm">{label}</div>
      <div className={`mt-1 break-words text-lg font-black ${color}`}>{value}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-white px-3 py-2">
      <span>{label}</span>
      <span className="font-semibold text-slate-950">{value}</span>
    </div>
  );
}

function OutCards({ label, count, cards }: { label: string; count: number | null; cards: string[] }) {
  return (
    <div className="rounded-md bg-white px-3 py-2 sm:col-span-2">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-950">{formatOuts(count)}</span>
      </div>
      {cards.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {cards.map((card) => (
            <span key={card} className={`rounded px-2 py-1 text-xs font-bold ${cardColor(card, true)}`}>
              {formatCard(card)}
            </span>
          ))}
        </div>
      ) : (
        <div className="text-xs text-slate-400">
          {count === null ? 'Нужен флоп/терн и карты игрока' : 'Аутов нет'}
        </div>
      )}
    </div>
  );
}

function TextInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        value={value}
        placeholder={placeholder}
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

function formatCard(card: string): string {
  const suit = card[1];
  const symbol = suit === 's' ? '♠' : suit === 'h' ? '♥' : suit === 'd' ? '♦' : '♣';
  return `${card[0]}${symbol}`;
}

function cardColor(card: string, filled: boolean): string {
  const isRed = card.endsWith('h') || card.endsWith('d');
  if (filled) return isRed ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-900';
  return isRed ? 'border-rose-200 bg-white text-rose-700' : 'border-slate-300 bg-white text-slate-900';
}

function methodLabel(result: EquityCalculation): string {
  if (result.method === 'outs') return 'Расчет по аутам';
  return result.method === 'exact' ? 'Точный перебор' : 'Monte Carlo';
}

function formatOuts(outs: number | null): string {
  return outs === null ? '-' : outs.toString();
}
