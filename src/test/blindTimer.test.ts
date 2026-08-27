import { describe, expect, it } from 'vitest';
import {
  MINUTE_MS,
  advanceTimerPastDeadline,
  createBlindLevel,
  formatClock,
  generateBlindStructure,
  getAverageStack,
  getAverageStackInBigBlinds,
  getEstimatedEndAt,
  getRemainingMs,
} from '../lib/blindTimer';

describe('blind timer', () => {
  it('uses the absolute end timestamp while running', () => {
    expect(
      getRemainingMs(
        {
          status: 'running',
          currentLevelIndex: 0,
          remainingMs: 15 * MINUTE_MS,
          endsAt: 110_000,
        },
        50_000,
      ),
    ).toBe(60_000);
  });

  it('formats tournament clock', () => {
    expect(formatClock(65_000)).toBe('01:05');
    expect(formatClock(0)).toBe('00:00');
  });

  it('skips every elapsed level after a long browser sleep', () => {
    const levels = [
      createBlindLevel(25, 50, 10),
      createBlindLevel(50, 100, 10),
      createBlindLevel(75, 150, 10),
    ];
    const timer = advanceTimerPastDeadline(
      levels,
      {
        status: 'running',
        currentLevelIndex: 0,
        remainingMs: 10 * MINUTE_MS,
        endsAt: 10 * MINUTE_MS,
      },
      21 * MINUTE_MS,
    );

    expect(timer.currentLevelIndex).toBe(2);
    expect(timer.remainingMs).toBe(9 * MINUTE_MS);
    expect(timer.endsAt).toBe(30 * MINUTE_MS);
  });

  it('calculates average stack and big blinds', () => {
    const level = createBlindLevel(500, 1000, 15);
    const averageStack = getAverageStack(20_000, 10, 5);

    expect(averageStack).toBe(40_000);
    expect(getAverageStackInBigBlinds(averageStack, level)).toBe(40);
  });

  it('estimates tournament finish from remaining levels', () => {
    const levels = [createBlindLevel(25, 50, 10), createBlindLevel(50, 100, 15)];
    expect(getEstimatedEndAt(levels, 0, 5 * MINUTE_MS, 0)).toBe(20 * MINUTE_MS);
  });

  it('generates a structure close to the target duration', () => {
    const levels = generateBlindStructure({
      targetHours: 2,
      levelMinutes: 15,
      firstSmallBlind: 25,
      firstBigBlind: 50,
      breakEvery: 4,
      breakMinutes: 10,
    });
    const duration = levels.reduce((sum, level) => sum + level.durationMinutes, 0);

    expect(duration).toBeGreaterThanOrEqual(120);
    expect(levels.some((level) => level.type === 'break')).toBe(true);
    expect(levels[0]).toMatchObject({ smallBlind: 25, bigBlind: 50 });
  });
});
