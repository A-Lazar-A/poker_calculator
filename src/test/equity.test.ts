import { describe, expect, it } from 'vitest';
import { calculateEquity, calculatePotOdds, parseCards } from '../lib/equity';

describe('calculatePotOdds', () => {
  it('calculates required equity and ratio for a call', () => {
    expect(calculatePotOdds(1000, 250)).toEqual({
      requiredEquity: 20,
      potOddsRatio: 4,
    });
  });
});

describe('parseCards', () => {
  it('normalizes common card notation', () => {
    expect(parseCards('Ah, 10d qs')).toEqual(['Ah', 'Td', 'Qs']);
  });
});

describe('calculateEquity', () => {
  it('uses exact enumeration when one board card remains', () => {
    const result = calculateEquity({
      equityMode: 'cards',
      heroCards: 'Ah Ad',
      opponentCards: 'Kh Kd',
      boardCards: '2c 7d Th 9s',
      potSize: 1000,
      callAmount: 250,
      simulations: 10000,
      outs: 9,
      cardsToCome: 2,
    });

    expect(result.method).toBe('exact');
    expect(result.totalRuns).toBe(44);
    expect(result.heroEquity).toBeGreaterThan(90);
    expect(result.requiredEquity).toBe(20);
    expect(result.isProfitableCall).toBe(true);
  });

  it('validates duplicate cards', () => {
    const result = calculateEquity({
      equityMode: 'cards',
      heroCards: 'Ah Ad',
      opponentCards: 'Ah Kd',
      boardCards: '',
      potSize: 1000,
      callAmount: 250,
      simulations: 10000,
      outs: 9,
      cardsToCome: 2,
    });

    expect(result.errors[0]).toContain('Повторяются карты');
  });

  it('allows empty opponent cards and simulates against a random hand', () => {
    const result = calculateEquity(
      {
        equityMode: 'cards',
        heroCards: 'Ah Ad',
        opponentCards: '',
        boardCards: '2c 7d Th',
        potSize: 1000,
        callAmount: 250,
        simulations: 1000,
        outs: 9,
        cardsToCome: 2,
      },
      () => 0.42,
    );

    expect(result.errors).toEqual([]);
    expect(result.method).toBe('monte-carlo');
    expect(result.opponentIsRandom).toBe(true);
    expect(result.totalRuns).toBe(1000);
    expect(result.heroOuts).toBe(11);
    expect(result.heroOutCards).toEqual(['As', 'Ac', 'Ts', 'Td', 'Tc', '7s', '7h', '7c', '2s', '2h', '2d']);
    expect(result.opponentOuts).toBeNull();
  });

  it('counts next-card outs when both hands are known', () => {
    const result = calculateEquity({
      equityMode: 'cards',
      heroCards: 'Ah Kh',
      opponentCards: 'Qs Qd',
      boardCards: '2c 7d Th',
      potSize: 1000,
      callAmount: 250,
      simulations: 1000,
      outs: 9,
      cardsToCome: 2,
    });

    expect(result.heroOuts).toBe(6);
    expect(result.opponentOuts).toBe(11);
    expect(result.heroOutCards).toEqual(['As', 'Ad', 'Ac', 'Ks', 'Kd', 'Kc']);
    expect(result.opponentOutCards).toEqual(['Qh', 'Qc', 'Ts', 'Td', 'Tc', '7s', '7h', '7c', '2s', '2h', '2d']);
  });

  it('counts opponent overtake outs when hero is ahead', () => {
    const result = calculateEquity({
      equityMode: 'cards',
      heroCards: 'Ah Ad',
      opponentCards: 'Kh Kd',
      boardCards: '2c 7d Th',
      potSize: 1000,
      callAmount: 250,
      simulations: 1000,
      outs: 9,
      cardsToCome: 2,
    });

    expect(result.heroOuts).toBe(11);
    expect(result.opponentOuts).toBe(2);
    expect(result.opponentOutCards).toEqual(['Ks', 'Kc']);
  });

  it('calculates equity by outs', () => {
    const result = calculateEquity({
      equityMode: 'outs',
      heroCards: '',
      opponentCards: '',
      boardCards: '',
      potSize: 1000,
      callAmount: 250,
      simulations: 10000,
      outs: 9,
      cardsToCome: 2,
    });

    expect(result.method).toBe('outs');
    expect(result.heroEquity).toBe(34.97);
    expect(result.heroOuts).toBe(9);
    expect(result.requiredEquity).toBe(20);
    expect(result.isProfitableCall).toBe(true);
  });
});
