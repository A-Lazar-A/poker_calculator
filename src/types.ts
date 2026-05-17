export type GameMode = 'cash' | 'tournament';

export type PayoutMode = 'percent' | 'amount';

export interface CashPlayer {
  id: string;
  name: string;
  entries: number;
  finalStack: number;
}

export interface TournamentPlayer {
  id: string;
  name: string;
  entries: number;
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
  payoutMode: PayoutMode;
}

export interface CashPlayerResult extends CashPlayer {
  paidIn: number;
  stackValue: number;
  balance: number;
}

export interface TournamentPlayerResult extends TournamentPlayer {
  paidIn: number;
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
  cashPlayers: CashPlayer[];
  tournamentPlayers: TournamentPlayer[];
  payouts: PayoutRule[];
}
