import { useEffect, useRef, useState } from 'react';
import {
  Coffee,
  Expand,
  Minus,
  MonitorUp,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MINUTE_MS,
  advanceTimerPastDeadline,
  formatBlindValue,
  formatClock,
  getAverageStackFromTotal,
  getAverageStackInBigBlinds,
  getEstimatedEndAt,
  getLevelDurationMs,
  getRemainingMs,
  getTimerProgress,
} from '../lib/blindTimer';
import type { BlindLevel, BlindStructureSettings, BlindTimerState } from '../types';
import { BlindStructureEditor } from './BlindStructureEditor';

interface BlindTimerPanelProps {
  structure: BlindStructureSettings;
  timer: BlindTimerState;
  totalChips: number;
  rebuyEndLevel: number;
  onStructureChange: (structure: BlindStructureSettings) => void;
  onTimerChange: (timer: BlindTimerState) => void;
}

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

export function BlindTimerPanel({
  structure,
  timer,
  totalChips,
  rebuyEndLevel,
  onStructureChange,
  onTimerChange,
}: BlindTimerPanelProps) {
  const [panel, setPanel] = useState<'timer' | 'structure'>('timer');
  const [now, setNow] = useState(Date.now());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const shellRef = useRef<HTMLElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const notifiedRef = useRef(new Set<string>());
  const advanceLockRef = useRef(false);

  const currentLevel = structure.levels[timer.currentLevelIndex];
  const nextLevel = structure.levels[timer.currentLevelIndex + 1];
  const currentPlayLevelNumber = structure.levels
    .slice(0, timer.currentLevelIndex + 1)
    .filter((level) => level.type === 'level').length;
  const rebuysAreOpen = currentLevel?.type === 'level' && currentPlayLevelNumber <= rebuyEndLevel;
  const remainingMs = getRemainingMs(timer, now);
  const averageStack = getAverageStackFromTotal(totalChips, structure.playersRemaining);
  const averageStackBb = getAverageStackInBigBlinds(averageStack, currentLevel);
  const estimatedEndAt = getEstimatedEndAt(structure.levels, timer.currentLevelIndex, remainingMs, now);

  useEffect(() => {
    if (timer.status !== 'running') return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [timer.status]);

  useEffect(() => {
    notifiedRef.current.clear();
    advanceLockRef.current = false;
  }, [timer.currentLevelIndex]);

  useEffect(() => {
    if (timer.status !== 'running' || remainingMs > 0 || advanceLockRef.current) return;
    advanceLockRef.current = true;
    const advancedTimer = advanceTimerPastDeadline(structure.levels, timer, Date.now());
    onTimerChange(advancedTimer);
    const advancedLevel = structure.levels[advancedTimer.currentLevelIndex];
    playBeep(advancedTimer.status === 'finished' ? 880 : advancedLevel?.type === 'break' ? 520 : 760, 0.35);
  }, [remainingMs, structure.levels, timer.currentLevelIndex, timer.status]);

  useEffect(() => {
    if (timer.status !== 'running' || !structure.soundEnabled) return;
    const warnings = [60_000, 10_000];
    warnings.forEach((threshold) => {
      const key = `${timer.currentLevelIndex}:${threshold}`;
      if (remainingMs <= threshold && remainingMs > 0 && !notifiedRef.current.has(key)) {
        notifiedRef.current.add(key);
        playBeep(threshold === 10_000 ? 920 : 680, threshold === 10_000 ? 0.18 : 0.12);
      }
    });
  }, [remainingMs, structure.soundEnabled, timer.currentLevelIndex, timer.status]);

  useEffect(() => {
    const handleFullscreen = () => setIsFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => document.removeEventListener('fullscreenchange', handleFullscreen);
  }, []);

  useEffect(() => {
    if (timer.status === 'running' && structure.wakeLockEnabled) void requestWakeLock();
    else void releaseWakeLock();
    return () => {
      if (timer.status !== 'running') void releaseWakeLock();
    };
  }, [structure.wakeLockEnabled, timer.status]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && timer.status === 'running' && structure.wakeLockEnabled) {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [structure.wakeLockEnabled, timer.status]);

  const playBeep = (frequency: number, duration: number) => {
    if (!structure.soundEnabled) return;
    const context = ensureAudioContext();
    if (!context) return;
    void context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  };

  const ensureAudioContext = (): AudioContext | null => {
    if (!structure.soundEnabled) return null;
    const context = audioContextRef.current ?? new window.AudioContext();
    audioContextRef.current = context;
    void context.resume();
    return context;
  };

  const requestWakeLock = async () => {
    const wakeLockApi = (navigator as Navigator & {
      wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
    }).wakeLock;
    if (!wakeLockApi || wakeLockRef.current) return;
    try {
      wakeLockRef.current = await wakeLockApi.request('screen');
    } catch {
      wakeLockRef.current = null;
    }
  };

  const releaseWakeLock = async () => {
    if (!wakeLockRef.current) return;
    await wakeLockRef.current.release();
    wakeLockRef.current = null;
  };

  const toggleTimer = () => {
    if (!currentLevel) return;
    setNow(Date.now());
    if (timer.status === 'running') {
      onTimerChange({ ...timer, status: 'paused', remainingMs, endsAt: null });
      return;
    }
    ensureAudioContext();
    const duration = timer.status === 'finished' || remainingMs <= 0 ? getLevelDurationMs(currentLevel) : remainingMs;
    onTimerChange({ ...timer, status: 'running', remainingMs: duration, endsAt: Date.now() + duration });
  };

  const goToLevel = (index: number) => {
    if (structure.levels.length === 0) return;
    const nextIndex = Math.max(0, Math.min(structure.levels.length - 1, index));
    const duration = getLevelDurationMs(structure.levels[nextIndex]);
    const running = timer.status === 'running';
    onTimerChange({
      status: running ? 'running' : 'paused',
      currentLevelIndex: nextIndex,
      remainingMs: duration,
      endsAt: running ? Date.now() + duration : null,
    });
    setNow(Date.now());
    playBeep(760, 0.18);
  };

  const resetLevel = () => {
    const duration = getLevelDurationMs(currentLevel);
    onTimerChange({ status: 'paused', currentLevelIndex: timer.currentLevelIndex, remainingMs: duration, endsAt: null });
    setNow(Date.now());
  };

  const extendCurrentLevel = (minutes: number) => {
    const nextRemainingMs = remainingMs + minutes * MINUTE_MS;
    onTimerChange({
      ...timer,
      remainingMs: nextRemainingMs,
      endsAt: timer.status === 'running' ? Date.now() + nextRemainingMs : null,
    });
    setNow(Date.now());
  };

  const handleStructureChange = (nextStructure: BlindStructureSettings) => {
    onStructureChange(nextStructure);
    const firstDuration = getLevelDurationMs(nextStructure.levels[0]);
    onTimerChange({ status: 'idle', currentLevelIndex: 0, remainingMs: firstDuration, endsAt: null });
    setNow(Date.now());
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await shellRef.current?.requestFullscreen();
  };

  const progress = getTimerProgress(currentLevel, remainingMs);

  return (
    <section
      ref={shellRef}
      className={`blind-timer-shell rounded-lg border border-slate-200 bg-white p-3 shadow-soft sm:p-4 ${
        isFullscreen ? 'overflow-y-auto' : ''
      }`}
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200 p-1 sm:w-72">
          <button
            type="button"
            onClick={() => setPanel('timer')}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold ${
              panel === 'timer' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Timer size={16} /> Таймер
          </button>
          <button
            type="button"
            onClick={() => setPanel('structure')}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold ${
              panel === 'structure' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Settings2 size={16} /> Структура
          </button>
        </div>
        {panel === 'timer' && (
          <div className="flex flex-wrap gap-1">
            <ControlButton
              label={structure.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              onClick={() => onStructureChange({ ...structure, soundEnabled: !structure.soundEnabled })}
            >
              {structure.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </ControlButton>
            <ControlButton
              label={structure.wakeLockEnabled ? 'Не выключать экран: включено' : 'Не выключать экран: выключено'}
              active={structure.wakeLockEnabled}
              onClick={() => onStructureChange({ ...structure, wakeLockEnabled: !structure.wakeLockEnabled })}
            >
              <MonitorUp size={18} />
            </ControlButton>
            <ControlButton label="Полный экран" onClick={() => void toggleFullscreen()}>
              <Expand size={18} />
            </ControlButton>
          </div>
        )}
      </div>

      {panel === 'structure' ? (
        <BlindStructureEditor structure={structure} onChange={handleStructureChange} />
      ) : currentLevel ? (
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <div className="text-sm font-bold uppercase tracking-[0.14em] text-emerald-700">
              {currentLevel.type === 'break' ? 'Перерыв' : `Уровень ${currentPlayLevelNumber}`}
            </div>
            <div className="mt-3 font-mono text-6xl font-black text-slate-950 sm:text-8xl lg:text-9xl">
              {formatClock(remainingMs)}
            </div>
            {currentLevel.type === 'break' ? (
              <div className="mt-5 flex flex-col items-center gap-3">
                <div className="inline-flex items-center gap-3 text-3xl font-black text-amber-700 sm:text-5xl">
                  <Coffee size={42} /> Перерыв
                </div>
                <button
                  type="button"
                  onClick={() => extendCurrentLevel(5)}
                  className="rounded-md border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
                >
                  +5 минут
                </button>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap items-end justify-center gap-x-5 gap-y-2">
                <span className="text-4xl font-black text-slate-950 sm:text-6xl">
                  {formatBlindValue(currentLevel.smallBlind)} / {formatBlindValue(currentLevel.bigBlind)}
                </span>
                {currentLevel.ante > 0 && (
                  <span className="pb-1 text-xl font-bold text-emerald-700 sm:text-2xl">
                    {structure.anteMode === 'big-blind' ? 'BB ante' : 'Ante'} {formatBlindValue(currentLevel.ante)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-emerald-600 transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>

          <div className="mt-5 flex items-center justify-center gap-2">
            <ControlButton label="Предыдущий уровень" onClick={() => goToLevel(timer.currentLevelIndex - 1)}>
              <SkipBack size={22} />
            </ControlButton>
            <ControlButton label="Сбросить текущий уровень" onClick={resetLevel}>
              <RotateCcw size={22} />
            </ControlButton>
            <button
              type="button"
              onClick={toggleTimer}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-950 text-white shadow-lg hover:bg-slate-800"
              title={timer.status === 'running' ? 'Пауза' : 'Старт'}
              aria-label={timer.status === 'running' ? 'Пауза' : 'Старт'}
            >
              {timer.status === 'running' ? <Pause size={28} /> : <Play className="ml-1" size={28} />}
            </button>
            <ControlButton label="Следующий уровень" onClick={() => goToLevel(timer.currentLevelIndex + 1)}>
              <SkipForward size={22} />
            </ControlButton>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-2 lg:grid-cols-5">
            <TimerMetric
              label="Следующий этап"
              value={nextLevel ? formatLevel(nextLevel) : 'Финиш'}
            />
            <TimerMetric label="Средний стек" value={formatBlindValue(averageStack)} />
            <TimerMetric label="Средний стек в BB" value={averageStackBb === null ? '-' : `${averageStackBb} BB`} />
            <TimerMetric
              label="Окончание примерно"
              value={new Date(estimatedEndAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
            />
            <TimerMetric
              label="Ребаи"
              value={
                rebuysAreOpen
                  ? `До конца уровня ${rebuyEndLevel}`
                  : 'Закрыты'
              }
            />
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <span className="text-sm font-semibold text-slate-600">Игроков осталось</span>
            <div className="flex items-center gap-2">
              <ControlButton
                label="Уменьшить число игроков"
                disabled={structure.playersRemaining <= 1}
                onClick={() =>
                  onStructureChange({ ...structure, playersRemaining: Math.max(1, structure.playersRemaining - 1) })
                }
              >
                <Minus size={18} />
              </ControlButton>
              <span className="min-w-10 text-center text-xl font-black text-slate-950">{structure.playersRemaining}</span>
              <ControlButton
                label="Увеличить число игроков"
                onClick={() => onStructureChange({ ...structure, playersRemaining: structure.playersRemaining + 1 })}
              >
                <Plus size={18} />
              </ControlButton>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500">Добавьте хотя бы один уровень в структуру.</div>
      )}
    </section>
  );
}

function formatLevel(level: BlindLevel): string {
  if (level.type === 'break') return `Перерыв ${level.durationMinutes} мин`;
  const ante = level.ante > 0 ? ` · ante ${formatBlindValue(level.ante)}` : '';
  return `${formatBlindValue(level.smallBlind)} / ${formatBlindValue(level.bigBlind)}${ante}`;
}

function TimerMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-24 flex-col justify-between rounded-lg bg-slate-50 p-3">
      <div className="text-xs font-semibold text-slate-500 sm:text-sm">{label}</div>
      <div className="mt-2 break-words text-lg font-black text-slate-950">{value}</div>
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-md border transition disabled:opacity-30 ${
        active ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-300 bg-white text-slate-700'
      }`}
    >
      {children}
    </button>
  );
}
