import type {
  BalanceEntry,
  CashCalculation,
  CashPlayer,
  CashSettings,
  PayoutRule,
  TournamentCalculation,
  TournamentPlayer,
  TournamentSettings,
  Transfer,
} from '../types';

const EPSILON = 0.009;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateTransfers(entries: BalanceEntry[]): Transfer[] {
  const debtors = entries
    .filter((entry) => entry.balance < -EPSILON)
    .map((entry) => ({ ...entry, balance: roundMoney(-entry.balance) }))
    .sort((a, b) => b.balance - a.balance);
  const creditors = entries
    .filter((entry) => entry.balance > EPSILON)
    .map((entry) => ({ ...entry, balance: roundMoney(entry.balance) }))
    .sort((a, b) => b.balance - a.balance);

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = roundMoney(Math.min(debtor.balance, creditor.balance));

    if (amount > EPSILON) {
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount,
      });
    }

    debtor.balance = roundMoney(debtor.balance - amount);
    creditor.balance = roundMoney(creditor.balance - amount);

    if (debtor.balance <= EPSILON) debtorIndex += 1;
    if (creditor.balance <= EPSILON) creditorIndex += 1;
  }

  return transfers;
}

export function calculateCashGame(
  settings: CashSettings,
  players: CashPlayer[],
): CashCalculation {
  const errors: string[] = [];
  if (settings.chipsPerMoney <= 0) errors.push('Курс фишек должен быть больше нуля.');
  if (settings.buyInAmount < 0) errors.push('Стоимость входа не может быть отрицательной.');

  const safeRate = settings.chipsPerMoney > 0 ? settings.chipsPerMoney : 1;
  const results = players.map((player) => {
    const paidIn = roundMoney(player.entries * settings.buyInAmount);
    const stackValue = roundMoney(player.finalStack / safeRate);
    return {
      ...player,
      paidIn,
      stackValue,
      balance: roundMoney(stackValue - paidIn),
    };
  });

  const totalPaidIn = roundMoney(results.reduce((sum, player) => sum + player.paidIn, 0));
  const totalStackValue = roundMoney(results.reduce((sum, player) => sum + player.stackValue, 0));
  const balanceDifference = roundMoney(totalStackValue - totalPaidIn);

  if (Math.abs(balanceDifference) > EPSILON) {
    errors.push(`Баланс не сходится: разница ${balanceDifference.toFixed(2)}.`);
  }

  return {
    players: results,
    totalPaidIn,
    totalStackValue,
    balanceDifference,
    transfers: calculateTransfers(results),
    errors,
  };
}

export function calculatePayoutAmounts(
  settings: TournamentSettings,
  prizePool: number,
  payouts: PayoutRule[],
): Map<number, number> {
  const amounts = new Map<number, number>();
  payouts.forEach((payout) => {
    const amount =
      settings.payoutMode === 'percent' ? (prizePool * payout.value) / 100 : payout.value;
    amounts.set(payout.place, roundMoney(amount));
  });
  return amounts;
}

export function calculateTournament(
  settings: TournamentSettings,
  players: TournamentPlayer[],
  payouts: PayoutRule[],
): TournamentCalculation {
  const errors: string[] = [];
  if (settings.buyInAmount < 0) errors.push('Стоимость входа не может быть отрицательной.');

  const prizePool = roundMoney(
    players.reduce((sum, player) => sum + player.entries * settings.buyInAmount, 0),
  );
  const payoutAmounts = calculatePayoutAmounts(settings, prizePool, payouts);
  const totalPayouts = roundMoney([...payoutAmounts.values()].reduce((sum, amount) => sum + amount, 0));
  const payoutDifference = roundMoney(totalPayouts - prizePool);

  if (Math.abs(payoutDifference) > EPSILON) {
    errors.push(`Сумма призовых отличается от фонда на ${payoutDifference.toFixed(2)}.`);
  }

  const occupiedPlaces = new Set<number>();
  const results = players.map((player) => {
    const place = typeof player.place === 'number' ? player.place : 0;
    if (place > 0) occupiedPlaces.add(place);
    const paidIn = roundMoney(player.entries * settings.buyInAmount);
    const prize = place > 0 ? payoutAmounts.get(place) ?? 0 : 0;
    return {
      ...player,
      paidIn,
      prize,
      balance: roundMoney(prize - paidIn),
    };
  });

  const missingPlaces = payouts
    .map((payout) => payout.place)
    .filter((place) => place > 0 && !occupiedPlaces.has(place));
  if (missingPlaces.length > 0) {
    errors.push(`Не назначены призовые места: ${missingPlaces.join(', ')}.`);
  }

  return {
    players: results,
    prizePool,
    totalPayouts,
    payoutDifference,
    transfers: calculateTransfers(results),
    errors,
  };
}
