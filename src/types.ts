export type GameMode = 'cash' | 'tournament' | 'equity';

export type PayoutMode = 'percent' | 'amount';

export type EquityMode = 'cards' | 'outs';

export type TournamentView = 'results' | 'blinds';

export type BlindLevelType = 'level' | 'break';

export type BlindTimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export type AnteMode = 'standard' | 'big-blind';

export interface CashPlayer {
  id: string;
  name: string;
  entries: number;
  finalStack: number;
}

export interface TournamentPlayer {
  id: string;
  name: string;
  rebuys: number;
  entries?: number;
  place: number | '';
}

export interface PayoutRule {
  id: string;
  place: number;
  value: number;
}

export interface CashSettings {
  sessionName: string;
  chipsPerMoney: number;
  buyInAmount: number;
}

export interface TournamentSettings {
  sessionName: string;
  buyInAmount: number;
  basePrizePool: number;
  freeRebuysPerPlayer: number;
  paidRebuyCost: number;
  paidRebuysToPrizePool: boolean;
  organizerName: string;
  rebuyEndLevel: number;
  payoutMode: PayoutMode;
}

export interface EquitySettings {
  equityMode: EquityMode;
  heroCards: string;
  opponentCards: string;
  boardCards: string;
  potSize: number;
  callAmount: number;
  simulations: number;
  outs: number;
  cardsToCome: 1 | 2;
}

export interface BlindLevel {
  id: string;
  type: BlindLevelType;
  durationMinutes: number;
  smallBlind: number;
  bigBlind: number;
  ante: number;
}

export interface BlindStructureSettings {
  levels: BlindLevel[];
  startingStack: number;
  playersRemaining: number;
  anteMode: AnteMode;
  soundEnabled: boolean;
  wakeLockEnabled: boolean;
}

export interface BlindTimerState {
  status: BlindTimerStatus;
  currentLevelIndex: number;
  remainingMs: number;
  endsAt: number | null;
}

export interface BlindTemplate {
  id: string;
  name: string;
  levels: BlindLevel[];
}

export interface CashPlayerResult extends CashPlayer {
  paidIn: number;
  stackValue: number;
  balance: number;
}

export interface TournamentPlayerResult extends TournamentPlayer {
  paidIn: number;
  freeRebuys: number;
  paidRebuys: number;
  prize: number;
  balance: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

export interface BalanceEntry {
  id: string;
  name: string;
  balance: number;
}

export interface CashCalculation {
  players: CashPlayerResult[];
  totalPaidIn: number;
  totalStackValue: number;
  balanceDifference: number;
  transfers: Transfer[];
  errors: string[];
}

export interface TournamentCalculation {
  players: TournamentPlayerResult[];
  prizePool: number;
  entryFees: number;
  rebuyFees: number;
  rebuyPrizeContribution: number;
  totalFreeRebuys: number;
  totalPaidRebuys: number;
  organizerBalance: number;
  totalPayouts: number;
  payoutDifference: number;
  transfers: Transfer[];
  errors: string[];
}

export interface PokerSession {
  id: string;
  savedAt: string;
  mode: GameMode;
  cashSettings: CashSettings;
  tournamentSettings: TournamentSettings;
  equitySettings: EquitySettings;
  blindStructure: BlindStructureSettings;
  blindTimer: BlindTimerState;
  cashPlayers: CashPlayer[];
  tournamentPlayers: TournamentPlayer[];
  payouts: PayoutRule[];
}
