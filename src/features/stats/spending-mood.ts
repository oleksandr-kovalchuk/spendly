const CALM_SHARE = 0.5;

// Of the money at hand (the balance plus the period's spending), not of the period's income,
// which often comes once a month
export function spentShareOf(balanceKopecks: number, expenseKopecks: number) {
  const atHand = balanceKopecks + expenseKopecks;
  return atHand > 0 ? expenseKopecks / atHand : undefined;
}

export function spendingMoodOf(balanceKopecks: number, expenseKopecks: number) {
  if (balanceKopecks < 0) return 1;

  const share = spentShareOf(balanceKopecks, expenseKopecks);
  if (share === undefined) return 0;

  return Math.min(Math.max((share - CALM_SHARE) / (1 - CALM_SHARE), 0), 1);
}
