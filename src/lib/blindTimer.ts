import type { BlindLevel, BlindStructureSettings, BlindTimerState } from '../types';

export const MINUTE_MS = 60_000;

const STANDARD_BLINDS = [
  [25, 50],
  [50, 100],
  [75, 150],
  [100, 200],
  [150, 300],
  [200, 400],
  [300, 600],
  [400, 800],
  [600, 1200],
  [800, 1600],
  [1000, 2000],
  [1500, 3000],
  [2000, 4000],
  [3000, 6000],
];

export function createBlindLevel(
  smallBlind: number,
  bigBlind: number,
  durationMinutes = 15,
  ante = 0,
): BlindLevel {
  return {
    id: crypto.randomUUID(),
    type: 'level',
    durationMinutes,
    smallBlind,
    bigBlind,
    ante,
  };
}

export function createBreak(durationMinutes = 10): BlindLevel {
  return {
    id: crypto.randomUUID(),
    type: 'break',
    durationMinutes,
    smallBlind: 0,
    bigBlind: 0,
    ante: 0,
  };
}

export function createDefaultBlindStructure(players = 8): BlindStructureSettings {
  return {
    levels: createPresetLevels('standard'),
    startingStack: 20_000,
    playersRemaining: Math.max(1, players),
    anteMode: 'standard',
    soundEnabled: true,
    wakeLockEnabled: true,
  };
}

export function createDefaultBlindTimer(levels: BlindLevel[]): BlindTimerState {
  return {
    status: 'idle',
    currentLevelIndex: 0,
    remainingMs: getLevelDurationMs(levels[0]),
    endsAt: null,
  };
}

export function createPresetLevels(preset: 'turbo' | 'standard' | 'deep'): BlindLevel[] {
  const duration = preset === 'turbo' ? 10 : preset === 'deep' ? 25 : 15;
  const breakEvery = preset === 'turbo' ? 5 : 4;
  const breakDuration = preset === 'deep' ? 15 : 10;
  const count = preset === 'turbo' ? 10 : preset === 'deep' ? 14 : 12;
  const levels: BlindLevel[] = [];

  STANDARD_BLINDS.slice(0, count).forEach(([smallBlind, bigBlind], index) => {
    levels.push(createBlindLevel(smallBlind, bigBlind, duration, index >= 4 ? Math.round(bigBlind / 8) : 0));
    if ((index + 1) % breakEvery === 0 && index + 1 < count) levels.push(createBreak(breakDuration));
  });

  return levels;
}

export interface BlindGeneratorInput {
  targetHours: number;
  levelMinutes: number;
  firstSmallBlind: number;
  firstBigBlind: number;
  breakEvery: number;
  breakMinutes: number;
}

export function generateBlindStructure(input: BlindGeneratorInput): BlindLevel[] {
  const targetMinutes = Math.max(60, input.targetHours * 60);
  const levelMinutes = Math.max(5, input.levelMinutes);
  const breakEvery = Math.max(2, Math.round(input.breakEvery));
  const breakMinutes = Math.max(0, input.breakMinutes);
  const multipliers = [1, 2, 3, 4, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200];
  const levels: BlindLevel[] = [];
  let elapsed = 0;
  let index = 0;

  while (elapsed < targetMinutes && index < multipliers.length) {
    const multiplier = multipliers[index];
    const smallBlind = roundBlind(input.firstSmallBlind * multiplier);
    const bigBlind = roundBlind(input.firstBigBlind * multiplier);
    levels.push(createBlindLevel(smallBlind, bigBlind, levelMinutes, index >= 4 ? roundBlind(bigBlind / 8) : 0));
    elapsed += levelMinutes;
    index += 1;

    if (index % breakEvery === 0 && elapsed + breakMinutes < targetMinutes) {
      levels.push(createBreak(breakMinutes));
      elapsed += breakMinutes;
    }
  }

  return levels;
}

export function getLevelDurationMs(level?: BlindLevel): number {
  return Math.max(1, level?.durationMinutes ?? 1) * MINUTE_MS;
}

export function getRemainingMs(timer: BlindTimerState, now = Date.now()): number {
  if (timer.status === 'running' && timer.endsAt !== null) return Math.max(0, timer.endsAt - now);
  return Math.max(0, timer.remainingMs);
}

export function advanceTimerPastDeadline(
  levels: BlindLevel[],
  timer: BlindTimerState,
  now = Date.now(),
): BlindTimerState {
  if (timer.status !== 'running' || timer.endsAt === null || timer.endsAt > now) return timer;

  let levelIndex = timer.currentLevelIndex;
  let endsAt = timer.endsAt;

  while (endsAt <= now) {
    levelIndex += 1;
    if (levelIndex >= levels.length) {
      return {
        status: 'finished',
        currentLevelIndex: Math.max(0, levels.length - 1),
        remainingMs: 0,
        endsAt: null,
      };
    }
    endsAt += getLevelDurationMs(levels[levelIndex]);
  }

  return {
    status: 'running',
    currentLevelIndex: levelIndex,
    remainingMs: endsAt - now,
    endsAt,
  };
}

export function getTimerProgress(level: BlindLevel | undefined, remainingMs: number): number {
  const duration = getLevelDurationMs(level);
  return Math.max(0, Math.min(100, ((duration - remainingMs) / duration) * 100));
}

export function getAverageStack(startingStack: number, totalEntries: number, playersRemaining: number): number {
  if (playersRemaining <= 0) return 0;
  return Math.round((startingStack * totalEntries) / playersRemaining);
}

export function getAverageStackFromTotal(totalChips: number, playersRemaining: number): number {
  if (playersRemaining <= 0) return 0;
  return Math.round(totalChips / playersRemaining);
}

export function getAverageStackInBigBlinds(averageStack: number, level?: BlindLevel): number | null {
  if (!level || level.type === 'break' || level.bigBlind <= 0) return null;
  return Math.round((averageStack / level.bigBlind) * 10) / 10;
}

export function getEstimatedEndAt(
  levels: BlindLevel[],
  currentLevelIndex: number,
  remainingMs: number,
  now = Date.now(),
): number {
  const futureMs = levels
    .slice(currentLevelIndex + 1)
    .reduce((sum, level) => sum + getLevelDurationMs(level), 0);
  return now + remainingMs + futureMs;
}

export function formatClock(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export function formatBlindValue(value: number): string {
  return new Intl.NumberFormat('ru-RU').format(value);
}

function roundBlind(value: number): number {
  if (value <= 100) return Math.max(1, Math.round(value / 5) * 5);
  if (value <= 1000) return Math.round(value / 25) * 25;
  return Math.round(value / 100) * 100;
}
