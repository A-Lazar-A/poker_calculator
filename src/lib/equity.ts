import { Hand } from 'pokersolver';
import type { EquitySettings } from '../types';
import { roundMoney } from './calculations';

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const SUITS = ['s', 'h', 'd', 'c'];
export const FULL_DECK = RANKS.flatMap((rank) => SUITS.map((suit) => `${rank}${suit}`));
const EXACT_ENUMERATION_LIMIT = 1081;

export interface EquityCalculation {
  heroEquity: number;
  opponentEquity: number;
  heroWins: number;
  opponentWins: number;
  ties: number;
  totalRuns: number;
  requiredEquity: number;
  potOddsRatio: number | null;
  expectedValue: number;
  isProfitableCall: boolean;
  method: 'exact' | 'monte-carlo' | 'outs';
  opponentIsRandom: boolean;
  heroOuts: number | null;
  opponentOuts: number | null;
  heroOutCards: string[];
  opponentOutCards: string[];
  errors: string[];
}

export function calculatePotOdds(potSize: number, callAmount: number) {
  const requiredEquity = callAmount > 0 ? callAmount / (potSize + callAmount) : 0;
  const potOddsRatio = callAmount > 0 ? potSize / callAmount : null;
  return {
    requiredEquity: roundMoney(requiredEquity * 100),
    potOddsRatio: potOddsRatio === null ? null : roundMoney(potOddsRatio),
  };
}

export function calculateEquity(settings: EquitySettings, random = Math.random): EquityCalculation {
  if (settings.equityMode === 'outs') {
    return calculateOutsEquity(settings);
  }

  const errors: string[] = [];
  const heroCards = parseCards(settings.heroCards);
  const opponentCards = parseCards(settings.opponentCards);
  const boardCards = parseCards(settings.boardCards);
  const allKnownCards = [...heroCards, ...opponentCards, ...boardCards];
  const duplicateCards = findDuplicates(allKnownCards);
  const opponentIsRandom = opponentCards.length === 0;

  if (heroCards.length !== 2) errors.push('Укажите ровно 2 карты героя.');
  if (opponentCards.length !== 0 && opponentCards.length !== 2) {
    errors.push('Карты оппонента можно оставить пустыми или указать ровно 2 карты.');
  }
  if (boardCards.length > 5) errors.push('На борде может быть максимум 5 карт.');
  if (duplicateCards.length > 0) errors.push(`Повторяются карты: ${duplicateCards.join(', ')}.`);
  if (settings.potSize < 0) errors.push('Размер банка не может быть отрицательным.');
  if (settings.callAmount < 0) errors.push('Размер колла не может быть отрицательным.');

  const potOdds = calculatePotOdds(settings.potSize, settings.callAmount);

  if (errors.length > 0) {
    return emptyResult(errors, potOdds.requiredEquity, potOdds.potOddsRatio);
  }

  const remainingDeck = FULL_DECK.filter((card) => !allKnownCards.includes(card));
  const nextCardOuts = calculateNextCardOuts(heroCards, opponentCards, boardCards, remainingDeck);
  const cardsToCompleteBoard = 5 - boardCards.length;
  const combinationsCount = countCombinations(remainingDeck.length, cardsToCompleteBoard);
  const method = opponentIsRandom || combinationsCount > EXACT_ENUMERATION_LIMIT ? 'monte-carlo' : 'exact';
  const runouts =
    method === 'exact' ? combinations(remainingDeck, cardsToCompleteBoard) : createMonteCarloRunouts(settings, random);

  let heroWins = 0;
  let opponentWins = 0;
  let ties = 0;

  runouts.forEach((runout) => {
    const opponentRunoutCards = opponentIsRandom ? runout.slice(0, 2) : opponentCards;
    const boardRunoutCards = opponentIsRandom ? runout.slice(2) : runout;
    const completedBoard = [...boardCards, ...boardRunoutCards];
    const heroHand = Hand.solve([...heroCards, ...completedBoard]);
    const opponentHand = Hand.solve([...opponentRunoutCards, ...completedBoard]);
    const winners = Hand.winners([heroHand, opponentHand]);

    if (winners.length === 2) ties += 1;
    else if (winners[0] === heroHand) heroWins += 1;
    else opponentWins += 1;
  });

  const totalRuns = runouts.length;
  const heroEquity = totalRuns > 0 ? ((heroWins + ties / 2) / totalRuns) * 100 : 0;
  const opponentEquity = totalRuns > 0 ? ((opponentWins + ties / 2) / totalRuns) * 100 : 0;
  const expectedValue = (heroEquity / 100) * (settings.potSize + settings.callAmount) - settings.callAmount;

  return {
    heroEquity: roundMoney(heroEquity),
    opponentEquity: roundMoney(opponentEquity),
    heroWins,
    opponentWins,
    ties,
    totalRuns,
    requiredEquity: potOdds.requiredEquity,
    potOddsRatio: potOdds.potOddsRatio,
    expectedValue: roundMoney(expectedValue),
    isProfitableCall: heroEquity + 0.0001 >= potOdds.requiredEquity,
    method,
    opponentIsRandom,
    heroOuts: nextCardOuts.heroOuts,
    opponentOuts: nextCardOuts.opponentOuts,
    heroOutCards: nextCardOuts.heroOutCards,
    opponentOutCards: nextCardOuts.opponentOutCards,
    errors,
  };
}

export function calculateOutsProbability(outs: number, cardsToCome: 1 | 2): number {
  const safeOuts = Math.max(0, Math.min(47, outs));
  if (cardsToCome === 1) {
    return (safeOuts / 46) * 100;
  }
  return (1 - ((47 - safeOuts) / 47) * ((46 - safeOuts) / 46)) * 100;
}

export function parseCards(input: string): string[] {
  return input
    .split(/[\s,;]+/)
    .map((card) => card.trim())
    .filter(Boolean)
    .map(normalizeCard)
    .filter((card): card is string => Boolean(card));
}

function normalizeCard(card: string): string | null {
  const normalized = card.toUpperCase().replace('10', 'T');
  const match = normalized.match(/^([AKQJT2-9])([SHDC])$/);
  if (!match) return null;
  return `${match[1]}${match[2].toLowerCase()}`;
}

function findDuplicates(cards: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  cards.forEach((card) => {
    if (seen.has(card)) duplicates.add(card);
    seen.add(card);
  });
  return [...duplicates];
}

function combinations<T>(items: T[], choose: number): T[][] {
  if (choose === 0) return [[]];
  if (choose > items.length) return [];

  const result: T[][] = [];
  const current: T[] = [];

  function visit(start: number) {
    if (current.length === choose) {
      result.push([...current]);
      return;
    }

    for (let index = start; index <= items.length - (choose - current.length); index += 1) {
      current.push(items[index]);
      visit(index + 1);
      current.pop();
    }
  }

  visit(0);
  return result;
}

function calculateOutsEquity(settings: EquitySettings): EquityCalculation {
  const errors: string[] = [];
  if (settings.outs < 0) errors.push('Количество аутов не может быть отрицательным.');
  if (settings.outs > 47) errors.push('Аутов не может быть больше 47.');
  if (settings.potSize < 0) errors.push('Размер банка не может быть отрицательным.');
  if (settings.callAmount < 0) errors.push('Размер колла не может быть отрицательным.');

  const potOdds = calculatePotOdds(settings.potSize, settings.callAmount);
  if (errors.length > 0) {
    return { ...emptyResult(errors, potOdds.requiredEquity, potOdds.potOddsRatio), method: 'outs' };
  }

  const heroEquity = calculateOutsProbability(settings.outs, settings.cardsToCome);
  const expectedValue = (heroEquity / 100) * (settings.potSize + settings.callAmount) - settings.callAmount;

  return {
    heroEquity: roundMoney(heroEquity),
    opponentEquity: roundMoney(100 - heroEquity),
    heroWins: 0,
    opponentWins: 0,
    ties: 0,
    totalRuns: 0,
    requiredEquity: potOdds.requiredEquity,
    potOddsRatio: potOdds.potOddsRatio,
    expectedValue: roundMoney(expectedValue),
    isProfitableCall: heroEquity + 0.0001 >= potOdds.requiredEquity,
    method: 'outs',
    opponentIsRandom: false,
    heroOuts: settings.outs,
    opponentOuts: null,
    heroOutCards: [],
    opponentOutCards: [],
    errors,
  };
}

function calculateNextCardOuts(
  heroCards: string[],
  opponentCards: string[],
  boardCards: string[],
  remainingDeck: string[],
): { heroOuts: number | null; opponentOuts: number | null; heroOutCards: string[]; opponentOutCards: string[] } {
  if (heroCards.length !== 2 || boardCards.length < 3 || boardCards.length >= 5) {
    return { heroOuts: null, opponentOuts: null, heroOutCards: [], opponentOutCards: [] };
  }

  if (opponentCards.length !== 2) {
    const heroOutCards = calculateImprovementOutCards(heroCards, boardCards, remainingDeck);
    return {
      heroOuts: heroOutCards.length,
      opponentOuts: null,
      heroOutCards,
      opponentOutCards: [],
    };
  }

  const currentLeader = compareHeadsUp(heroCards, opponentCards, boardCards);
  const heroOutCards =
    currentLeader === 'hero'
      ? calculateImprovementOutCards(heroCards, boardCards, remainingDeck)
      : calculateOvertakeOutCards('hero', heroCards, opponentCards, boardCards, remainingDeck);
  const opponentOutCards =
    currentLeader === 'opponent'
      ? calculateImprovementOutCards(opponentCards, boardCards, remainingDeck)
      : calculateOvertakeOutCards('opponent', heroCards, opponentCards, boardCards, remainingDeck);

  return {
    heroOuts: heroOutCards.length,
    opponentOuts: opponentOutCards.length,
    heroOutCards,
    opponentOutCards,
  };
}

function calculateImprovementOutCards(heroCards: string[], boardCards: string[], remainingDeck: string[]): string[] {
  const currentHand = Hand.solve([...heroCards, ...boardCards]);
  return remainingDeck.filter((card) => {
    const nextHand = Hand.solve([...heroCards, ...boardCards, card]);
    return nextHand.rank > currentHand.rank;
  });
}

function calculateOvertakeOutCards(
  player: 'hero' | 'opponent',
  heroCards: string[],
  opponentCards: string[],
  boardCards: string[],
  remainingDeck: string[],
): string[] {
  return remainingDeck.filter((card) => {
    const nextBoard = [...boardCards, card];
    return compareHeadsUp(heroCards, opponentCards, nextBoard) === player;
  });
}

function compareHeadsUp(
  heroCards: string[],
  opponentCards: string[],
  boardCards: string[],
): 'hero' | 'opponent' | 'tie' {
  const heroHand = Hand.solve([...heroCards, ...boardCards]);
  const opponentHand = Hand.solve([...opponentCards, ...boardCards]);
  const winners = Hand.winners([heroHand, opponentHand]);

  if (winners.length === 2) return 'tie';
  return winners[0] === heroHand ? 'hero' : 'opponent';
}

function createMonteCarloRunouts(settings: EquitySettings, random: () => number): string[][] {
  const heroCards = parseCards(settings.heroCards);
  const opponentCards = parseCards(settings.opponentCards);
  const boardCards = parseCards(settings.boardCards);
  const knownCards = [...heroCards, ...opponentCards, ...boardCards];
  const deck = FULL_DECK.filter((card) => !knownCards.includes(card));
  const opponentIsRandom = opponentCards.length === 0;
  const cardsToDraw = (opponentIsRandom ? 2 : 0) + (5 - boardCards.length);
  const runs = Math.max(1000, Math.min(50000, Math.round(settings.simulations || 10000)));
  return Array.from({ length: runs }, () => shuffle(deck, random).slice(0, cardsToDraw));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function countCombinations(total: number, choose: number): number {
  if (choose < 0 || choose > total) return 0;
  let result = 1;
  for (let index = 1; index <= choose; index += 1) {
    result = (result * (total - choose + index)) / index;
  }
  return result;
}

function emptyResult(errors: string[], requiredEquity: number, potOddsRatio: number | null): EquityCalculation {
  return {
    heroEquity: 0,
    opponentEquity: 0,
    heroWins: 0,
    opponentWins: 0,
    ties: 0,
    totalRuns: 0,
    requiredEquity,
    potOddsRatio,
    expectedValue: 0,
    isProfitableCall: false,
    method: 'exact',
    opponentIsRandom: false,
    heroOuts: null,
    opponentOuts: null,
    heroOutCards: [],
    opponentOutCards: [],
    errors,
  };
}
