import type { ComponentProps, ReactNode } from "react";

import type { CategoryType } from "@/shared/db/app-constants";

import { BalanceBar } from "./balance-bar";
import { BreakdownTypeProvider, TrendOfType } from "./breakdown-type";
import { CategoryBreakdown } from "./category-breakdown";
import { PeriodTotals } from "./period-totals";
import { spendingMoodOf } from "./spending-mood";

type PeriodStatsProps = {
  totals: ComponentProps<typeof PeriodTotals>;
  breakdown: ComponentProps<typeof CategoryBreakdown>["breakdown"];
  emptyAction: ReactNode;
  trend: Record<CategoryType, ReactNode>;
};

export function PeriodStats({ totals, breakdown, emptyAction, trend }: PeriodStatsProps) {
  // The bar sits outside the query container: its containment would pin a fixed child to it
  return (
    <BreakdownTypeProvider>
      <div className="balance-scope">
        <BalanceBar
          balanceKopecks={totals.balanceKopecks}
          mood={spendingMoodOf(totals.balanceKopecks, totals.expenseKopecks)}
        />
        <div className="@container">
          <div className="grid stagger gap-4 @3xl:grid-cols-12">
            <div className="balance-timeline @3xl:col-span-6">
              <PeriodTotals {...totals} trend={<TrendOfType trend={trend} />} />
            </div>
            <CategoryBreakdown
              breakdown={breakdown}
              emptyAction={emptyAction}
              className="@3xl:col-span-6"
            />
          </div>
        </div>
      </div>
    </BreakdownTypeProvider>
  );
}
