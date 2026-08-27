import { describe, expect, it } from 'vitest';
import { calculateCashGame, calculateTournament, calculateTransfers } from '../lib/calculations';

const tournamentSettings = {
  sessionName: 'Tournament',
  buyInAmount: 500,
  basePrizePool: 0,
  freeRebuysPerPlayer: 0,
  paidRebuyCost: 500,
  paidRebuysToPrizePool: true,
  organizerName: 'Организатор',
  rebuyEndLevel: 6,
  payoutMode: 'percent' as const,
};

describe('calculateCashGame', () => {
  it('counts paid in, stack value and balances', () => {
    const result = calculateCashGame(
      { sessionName: 'Cash', chipsPerMoney: 5, buyInAmount: 500 },
      [
        { id: 'a', name: 'A', entries: 1, finalStack: 4000 },
        { id: 'b', name: 'B', entries: 1, finalStack: 1000 },
      ],
    );

    expect(result.players[0].paidIn).toBe(500);
    expect(result.players[0].stackValue).toBe(800);
    expect(result.players[0].balance).toBe(300);
    expect(result.players[1].balance).toBe(-300);
    expect(result.balanceDifference).toBe(0);
    expect(result.transfers).toEqual([{ from: 'B', to: 'A', amount: 300 }]);
  });

  it('reports imbalance when stacks do not equal buy-ins', () => {
    const result = calculateCashGame(
      { sessionName: 'Cash', chipsPerMoney: 5, buyInAmount: 500 },
      [{ id: 'a', name: 'A', entries: 1, finalStack: 1000 }],
    );

    expect(result.balanceDifference).toBe(-300);
    expect(result.errors[0]).toContain('Баланс не сходится');
  });
});

describe('calculateTournament', () => {
  it('calculates prize pool, prizes and balances by percent payouts', () => {
    const result = calculateTournament(
      tournamentSettings,
      [
        { id: 'a', name: 'A', rebuys: 0, place: 1 },
        { id: 'b', name: 'B', rebuys: 0, place: 2 },
        { id: 'c', name: 'C', rebuys: 0, place: '' },
      ],
      [
        { id: 'p1', place: 1, value: 70 },
        { id: 'p2', place: 2, value: 30 },
      ],
    );

    expect(result.prizePool).toBe(1500);
    expect(result.totalPayouts).toBe(1500);
    expect(result.players.map((player) => player.balance)).toEqual([550, -50, -500]);
    expect(result.errors).toEqual([]);
  });

  it('calculates manual amount payouts and reports mismatch', () => {
    const result = calculateTournament(
      { ...tournamentSettings, payoutMode: 'amount' },
      [
        { id: 'a', name: 'A', rebuys: 0, place: 1 },
        { id: 'b', name: 'B', rebuys: 0, place: 2 },
      ],
      [
        { id: 'p1', place: 1, value: 700 },
        { id: 'p2', place: 2, value: 100 },
      ],
    );

    expect(result.prizePool).toBe(1000);
    expect(result.totalPayouts).toBe(800);
    expect(result.payoutDifference).toBe(-200);
    expect(result.errors[0]).toContain('Сумма призовых');
  });

  it('supports a free entry, one free rebuy and paid rebuys added to the prize pool', () => {
    const result = calculateTournament(
      {
        ...tournamentSettings,
        buyInAmount: 0,
        basePrizePool: 10_000,
        freeRebuysPerPlayer: 1,
      },
      [
        { id: 'a', name: 'A', rebuys: 3, place: 1 },
        { id: 'b', name: 'B', rebuys: 1, place: 2 },
        { id: 'c', name: 'C', rebuys: 0, place: '' },
      ],
      [
        { id: 'p1', place: 1, value: 70 },
        { id: 'p2', place: 2, value: 30 },
      ],
    );

    expect(result.totalFreeRebuys).toBe(2);
    expect(result.totalPaidRebuys).toBe(2);
    expect(result.rebuyFees).toBe(1000);
    expect(result.prizePool).toBe(11_000);
    expect(result.players[0]).toMatchObject({ freeRebuys: 1, paidRebuys: 2, paidIn: 1000 });
    expect(result.organizerBalance).toBe(-10_000);
  });

  it('keeps paid rebuy money outside the prize pool when the option is disabled', () => {
    const result = calculateTournament(
      {
        ...tournamentSettings,
        buyInAmount: 0,
        basePrizePool: 10_000,
        freeRebuysPerPlayer: 1,
        paidRebuysToPrizePool: false,
      },
      [
        { id: 'a', name: 'A', rebuys: 2, place: 1 },
        { id: 'b', name: 'B', rebuys: 0, place: 2 },
      ],
      [
        { id: 'p1', place: 1, value: 70 },
        { id: 'p2', place: 2, value: 30 },
      ],
    );

    expect(result.rebuyFees).toBe(500);
    expect(result.rebuyPrizeContribution).toBe(0);
    expect(result.prizePool).toBe(10_000);
    expect(result.organizerBalance).toBe(-9500);
  });
});

describe('calculateTransfers', () => {
  it('minimizes transfers between debtors and creditors', () => {
    const transfers = calculateTransfers([
      { id: 'a', name: 'A', balance: 300 },
      { id: 'b', name: 'B', balance: -200 },
      { id: 'c', name: 'C', balance: -100 },
    ]);

    expect(transfers).toEqual([
      { from: 'B', to: 'A', amount: 200 },
      { from: 'C', to: 'A', amount: 100 },
    ]);
  });

  it('rounds amounts to two decimals', () => {
    const transfers = calculateTransfers([
      { id: 'a', name: 'A', balance: 10.005 },
      { id: 'b', name: 'B', balance: -10.005 },
    ]);

    expect(transfers).toEqual([{ from: 'B', to: 'A', amount: 10.01 }]);
  });
});
