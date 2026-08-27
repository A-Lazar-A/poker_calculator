import { describe, expect, it } from 'vitest';
import tournamentConfigJson from '../../configs/home-tournament-11.json';
import { calculateTournament } from '../lib/calculations';
import type { PokerSession } from '../types';

const tournamentConfig = tournamentConfigJson as unknown as PokerSession;

describe('11-player home tournament config', () => {
  it('matches the guaranteed prize pool and blind structure', () => {
    const result = calculateTournament(
      tournamentConfig.tournamentSettings,
      tournamentConfig.tournamentPlayers,
      tournamentConfig.payouts,
    );

    expect(result.prizePool).toBe(15_000);
    expect(result.players.slice(0, 3).map((player) => player.prize)).toEqual([0, 0, 0]);
    expect(tournamentConfig.blindStructure.levels).toHaveLength(16);
    expect(tournamentConfig.blindStructure.levels[5]).toMatchObject({ smallBlind: 8, bigBlind: 16, ante: 16 });
    expect(tournamentConfig.blindStructure.levels[6]).toMatchObject({ type: 'break', durationMinutes: 15 });
    expect(tournamentConfig.blindStructure.anteMode).toBe('big-blind');
  });

  it('adds only the second rebuy to the prize pool', () => {
    const players = tournamentConfig.tournamentPlayers.map((player, index) => ({
      ...player,
      rebuys: index === 0 ? 2 : 0,
      place: index < 3 ? index + 1 : ('' as const),
    }));
    const result = calculateTournament(tournamentConfig.tournamentSettings, players, tournamentConfig.payouts);

    expect(result.totalFreeRebuys).toBe(1);
    expect(result.totalPaidRebuys).toBe(1);
    expect(result.prizePool).toBe(16_000);
    expect(result.players.slice(0, 3).map((player) => player.prize)).toEqual([8000, 4800, 3200]);
  });
});
