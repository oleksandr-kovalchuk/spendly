const CALM_SHARE = 0.5;

// Against the money at hand, not the period's income, which often comes once a month: the balance
// plus the period's spending. 0 up to half of it spent, 1 from all of it or a negative balance
export function spendingMoodOf(balanceKopecks: number, expenseKopecks: number) {
  if (balanceKopecks < 0) return 1;

  const atHand = balanceKopecks + expenseKopecks;
  if (atHand === 0) return 0;

  const share = expenseKopecks / atHand;
  return Math.min(Math.max((share - CALM_SHARE) / (1 - CALM_SHARE), 0), 1);
}
