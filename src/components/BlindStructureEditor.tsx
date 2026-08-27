import { useState } from 'react';
import { ArrowDown, ArrowUp, Coffee, Copy, Plus, Save, Trash2, WandSparkles } from 'lucide-react';
import {
  createBlindLevel,
  createBreak,
  createPresetLevels,
  generateBlindStructure,
} from '../lib/blindTimer';
import { deleteBlindTemplate, loadBlindTemplates, saveBlindTemplate } from '../lib/storage';
import type { BlindLevel, BlindStructureSettings, BlindTemplate } from '../types';

interface BlindStructureEditorProps {
  structure: BlindStructureSettings;
  onChange: (structure: BlindStructureSettings) => void;
}

export function BlindStructureEditor({ structure, onChange }: BlindStructureEditorProps) {
  const [templates, setTemplates] = useState<BlindTemplate[]>(() => loadBlindTemplates());
  const [templateName, setTemplateName] = useState('Моя структура');
  const [generator, setGenerator] = useState({
    targetHours: 4,
    levelMinutes: 15,
    firstSmallBlind: 25,
    firstBigBlind: 50,
    breakEvery: 4,
    breakMinutes: 10,
  });

  const updateLevels = (levels: BlindLevel[]) => onChange({ ...structure, levels });

  const updateLevel = (id: string, patch: Partial<BlindLevel>) => {
    updateLevels(structure.levels.map((level) => (level.id === id ? { ...level, ...patch } : level)));
  };

  const moveLevel = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= structure.levels.length) return;
    const levels = [...structure.levels];
    [levels[index], levels[target]] = [levels[target], levels[index]];
    updateLevels(levels);
  };

  const duplicateLevel = (index: number) => {
    const source = structure.levels[index];
    const copy = { ...source, id: crypto.randomUUID() };
    const levels = [...structure.levels];
    levels.splice(index + 1, 0, copy);
    updateLevels(levels);
  };

  const handleSaveTemplate = () => {
    const name = templateName.trim();
    if (!name) return;
    setTemplates(
      saveBlindTemplate({
        id: crypto.randomUUID(),
        name,
        levels: structure.levels.map((level) => ({ ...level, id: crypto.randomUUID() })),
      }),
    );
  };

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <NumberField
            label="Стартовый стек"
            value={structure.startingStack}
            min={1}
            onChange={(startingStack) => onChange({ ...structure, startingStack })}
          />
          <label className="min-w-40 space-y-1 text-sm font-medium text-slate-600">
            <span>Тип ante</span>
            <select
              value={structure.anteMode}
              onChange={(event) =>
                onChange({ ...structure, anteMode: event.target.value as BlindStructureSettings['anteMode'] })
              }
              className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none focus:border-slate-950"
            >
              <option value="standard">Обычное ante</option>
              <option value="big-blind">Big Blind Ante</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <PresetButton label="Быстрый" onClick={() => updateLevels(createPresetLevels('turbo'))} />
            <PresetButton label="Обычный" onClick={() => updateLevels(createPresetLevels('standard'))} />
            <PresetButton label="Глубокий" onClick={() => updateLevels(createPresetLevels('deep'))} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[720px] space-y-2">
            <div className="grid grid-cols-[42px_76px_90px_1fr_1fr_1fr_148px] gap-2 px-2 text-xs font-semibold text-slate-500">
              <span>#</span>
              <span>Тип</span>
              <span>Минуты</span>
              <span>SB</span>
              <span>BB</span>
              <span>Ante</span>
              <span className="text-right">Действия</span>
            </div>
            {structure.levels.map((level, index) => (
              <div
                key={level.id}
                className={`grid grid-cols-[42px_76px_90px_1fr_1fr_1fr_148px] items-center gap-2 rounded-md border p-2 ${
                  level.type === 'break' ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'
                }`}
              >
                <span className="text-sm font-bold text-slate-500">{index + 1}</span>
                <span className="text-sm font-semibold text-slate-800">
                  {level.type === 'break' ? 'Перерыв' : 'Уровень'}
                </span>
                <CompactNumber
                  value={level.durationMinutes}
                  min={1}
                  onChange={(durationMinutes) => updateLevel(level.id, { durationMinutes })}
                />
                {level.type === 'level' ? (
                  <>
                    <CompactNumber
                      value={level.smallBlind}
                      min={0}
                      onChange={(smallBlind) => updateLevel(level.id, { smallBlind })}
                    />
                    <CompactNumber
                      value={level.bigBlind}
                      min={0}
                      onChange={(bigBlind) => updateLevel(level.id, { bigBlind })}
                    />
                    <CompactNumber value={level.ante} min={0} onChange={(ante) => updateLevel(level.id, { ante })} />
                  </>
                ) : (
                  <div className="col-span-3 text-sm text-amber-800">Без блайндов</div>
                )}
                <div className="flex justify-end gap-1">
                  <IconButton label="Выше" onClick={() => moveLevel(index, -1)} disabled={index === 0}>
                    <ArrowUp size={16} />
                  </IconButton>
                  <IconButton
                    label="Ниже"
                    onClick={() => moveLevel(index, 1)}
                    disabled={index === structure.levels.length - 1}
                  >
                    <ArrowDown size={16} />
                  </IconButton>
                  <IconButton label="Дублировать" onClick={() => duplicateLevel(index)}>
                    <Copy size={16} />
                  </IconButton>
                  <IconButton
                    label="Удалить"
                    danger
                    onClick={() => updateLevels(structure.levels.filter((item) => item.id !== level.id))}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateLevels([...structure.levels, createBlindLevel(100, 200)])}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white"
          >
            <Plus size={16} /> Уровень
          </button>
          <button
            type="button"
            onClick={() => updateLevels([...structure.levels, createBreak()])}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-amber-300 px-3 text-sm font-semibold text-amber-800"
          >
            <Coffee size={16} /> Перерыв
          </button>
        </div>
      </section>

      <section className="border-t border-slate-200 pt-5">
        <h3 className="mb-3 text-base font-bold text-slate-950">Генератор структуры</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField
            label="Длительность, часов"
            value={generator.targetHours}
            min={1}
            step={0.5}
            onChange={(targetHours) => setGenerator({ ...generator, targetHours })}
          />
          <NumberField
            label="Уровень, минут"
            value={generator.levelMinutes}
            min={5}
            onChange={(levelMinutes) => setGenerator({ ...generator, levelMinutes })}
          />
          <NumberField
            label="Перерыв каждые"
            value={generator.breakEvery}
            min={2}
            onChange={(breakEvery) => setGenerator({ ...generator, breakEvery })}
          />
          <NumberField
            label="Первый SB"
            value={generator.firstSmallBlind}
            min={1}
            onChange={(firstSmallBlind) => setGenerator({ ...generator, firstSmallBlind })}
          />
          <NumberField
            label="Первый BB"
            value={generator.firstBigBlind}
            min={1}
            onChange={(firstBigBlind) => setGenerator({ ...generator, firstBigBlind })}
          />
          <NumberField
            label="Перерыв, минут"
            value={generator.breakMinutes}
            min={0}
            onChange={(breakMinutes) => setGenerator({ ...generator, breakMinutes })}
          />
        </div>
        <button
          type="button"
          onClick={() => updateLevels(generateBlindStructure(generator))}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <WandSparkles size={16} /> Сгенерировать
        </button>
      </section>

      <section className="border-t border-slate-200 pt-5">
        <h3 className="mb-3 text-base font-bold text-slate-950">Мои шаблоны</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={templateName}
            onChange={(event) => setTemplateName(event.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-slate-950 sm:text-sm"
          />
          <button
            type="button"
            onClick={handleSaveTemplate}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white"
          >
            <Save size={16} /> Сохранить шаблон
          </button>
        </div>
        {templates.length > 0 && (
          <div className="mt-3 space-y-2">
            {templates.map((template) => (
              <div key={template.id} className="flex items-center justify-between gap-3 rounded-md bg-slate-50 p-3">
                <button
                  type="button"
                  onClick={() =>
                    updateLevels(template.levels.map((level) => ({ ...level, id: crypto.randomUUID() })))
                  }
                  className="min-w-0 text-left"
                >
                  <span className="block truncate font-semibold text-slate-950">{template.name}</span>
                  <span className="text-xs text-slate-500">{template.levels.length} этапов</span>
                </button>
                <IconButton
                  label="Удалить шаблон"
                  danger
                  onClick={() => setTemplates(deleteBlindTemplate(template.id))}
                >
                  <Trash2 size={16} />
                </IconButton>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PresetButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-10 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
    >
      {label}
    </button>
  );
}

function NumberField({
  label,
  value,
  min,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="min-w-36 space-y-1 text-sm font-medium text-slate-600">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-base text-slate-950 outline-none focus:border-slate-950 sm:text-sm"
      />
    </label>
  );
}

function CompactNumber({ value, min, onChange }: { value: number; min: number; onChange: (value: number) => void }) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      onChange={(event) => onChange(Number(event.target.value))}
      className="h-9 min-w-0 rounded-md border border-slate-300 px-2 text-sm text-slate-950 outline-none focus:border-slate-950"
    />
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-md border disabled:opacity-30 ${
        danger ? 'border-rose-200 text-rose-700' : 'border-slate-300 text-slate-700'
      }`}
    >
      {children}
    </button>
  );
}
