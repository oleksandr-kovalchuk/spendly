import type { ComponentProps } from "react";

import {
  directionTo,
  periodOf,
  stepPeriod,
  toPeriodQuery,
  type Period,
} from "@/features/periods/period";
import { daysOf } from "@/features/stats/calendar-days";
import type { SpendingTrend } from "@/features/stats/spending-trend";
import type { DayTotal } from "@/features/stats/stats.dal";
import { monthOf } from "@/shared/lib/time-zone";

type Range = Pick<Period, "from" | "to">;
type Comparison = NonNullable<ReturnType<typeof comparisonOf>>;
type SpendingBar = ComponentProps<typeof SpendingTrend>["bars"][number];

const MONTH_KEY_LENGTH = "YYYY-MM".length;
const YEAR_KEY_LENGTH = "YYYY".length;

export function trendScopeOf(period: Period): Period {
  return period.type === "year" ? period : { type: "month", ...monthOf(period.from) };
}

// Against the same dates of the previous scope, so a month in progress compares fairly
export function comparisonOf(scope: Period, today: string) {
  if (today < scope.from) return undefined;
  const previous = stepPeriod(scope, -1);
  if (!previous) return undefined;

  const isPartial = today < scope.to;
  const current = { from: scope.from, to: isPartial ? today : scope.to };
  const prefixLength = scope.type === "year" ? YEAR_KEY_LENGTH : MONTH_KEY_LENGTH;
  const sameDate = previous.from.slice(0, prefixLength) + current.to.slice(prefixLength);
  // A date the earlier month lacks (the 31st, 29 February) becomes that month's last day
  const monthEnd = monthOf(sameDate).to;

  return {
    current,
    previous: { from: previous.from, to: sameDate < monthEnd ? sameDate : monthEnd },
    isPartial,
  };
}

export function changeShareOf(currentKopecks: number, previousKopecks: number) {
  return previousKopecks === 0 ? undefined : currentKopecks / previousKopecks - 1;
}

export function spendingIn(spending: DayTotal[], range: Range) {
  return spending
    .filter(({ day }) => range.from <= day && day <= range.to)
    .reduce((sum, { amountKopecks }) => sum + amountKopecks, 0);
}

export function spendingComparisonOf(
  comparison: Comparison,
  spending: DayTotal[],
  previousSpending: DayTotal[],
) {
  const currentKopecks = spendingIn(spending, comparison.current);
  const previousKopecks = spendingIn(previousSpending, comparison.previous);
  if (currentKopecks === 0 && previousKopecks === 0) return undefined;

  return {
    changeShare: changeShareOf(currentKopecks, previousKopecks),
    previousKopecks,
    isPartial: comparison.isPartial,
  };
}

// A bar opens its day, or its month in a year
export function spendingBarsOf(scope: Period, shown: Period, spending: DayTotal[], today: string) {
  const amounts = new Map(spending.map(({ day, amountKopecks }) => [day, amountKopecks]));
  const isYear = scope.type === "year";
  const keyOf = (day: string) => (isYear ? day.slice(0, MONTH_KEY_LENGTH) : day);
  const bars = new Map<string, SpendingBar>();
  for (const day of daysOf(scope)) {
    const key = keyOf(day);
    const bar = bars.get(key) ?? {
      day,
      amountKopecks: 0,
      isSelected: false,
      query: toPeriodQuery(periodOf(isYear ? "month" : "day", day), today),
      direction: directionTo(day, shown),
    };
    bars.set(key, {
      ...bar,
      amountKopecks: bar.amountKopecks + (amounts.get(day) ?? 0),
      isSelected: bar.isSelected || (shown.from <= day && day <= shown.to),
    });
  }

  return [...bars.values()];
}
