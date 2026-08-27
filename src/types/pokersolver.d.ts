declare module 'pokersolver' {
  interface SolvedHand {
    name: string;
    descr: string;
    rank: number;
  }

  export const Hand: {
    solve(cards: string[], game?: string, canDisqualify?: boolean): SolvedHand;
    winners(hands: SolvedHand[]): SolvedHand[];
  };
}
