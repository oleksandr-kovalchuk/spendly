import "server-only";

import { and, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";

import type { CategoryType } from "@/shared/db/app-constants";
import { requireUser } from "@/shared/auth/session";
import type { CategoryName } from "@/shared/categories/category-label";
import { categories, transactions } from "@/shared/db/app-schema";
import { db } from "@/shared/db/client";

// The balance is carried over: all income minus all expenses up to the period's last day
export type PeriodTotals = {
  incomeKopecks: number;
  expenseKopecks: number;
  balanceKopecks: number;
};

export type CategoryTotal = {
  categoryId: string;
  type: CategoryType;
  category: CategoryName;
  amountKopecks: number;
};

export type DaySpending = { day: string; amountKopecks: number };

export type BiggestExpense = { amountKopecks: number; category: CategoryName };

// Inclusive `YYYY-MM-DD` days
type Range = { from: string; to: string };

function inRange(userId: string, range: Range) {
  return and(
    eq(transactions.userId, userId),
    gte(transactions.occurredOn, range.from),
    lte(transactions.occurredOn, range.to),
  );
}

// pg returns the `sum` of a bigint as a string
const sumOf = (condition: SQL) =>
  sql`coalesce(sum(${transactions.amountKopecks}) filter (where ${condition}), 0)`.mapWith(Number);

export async function getPeriodTotals(range: Range): Promise<PeriodTotals> {
  const { id: userId } = await requireUser();
  const isIncome = sql`${categories.type} = 'income'`;
  const isExpense = sql`${categories.type} = 'expense'`;
  const inPeriod = sql`${transactions.occurredOn} >= ${range.from}`;
  const [row] = await db
    .select({
      incomeKopecks: sumOf(sql`${isIncome} and ${inPeriod}`),
      expenseKopecks: sumOf(sql`${isExpense} and ${inPeriod}`),
      balanceKopecks: sql`${sumOf(isIncome)} - ${sumOf(isExpense)}`.mapWith(Number),
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(eq(transactions.userId, userId), lte(transactions.occurredOn, range.to)));

  return row ?? { incomeKopecks: 0, expenseKopecks: 0, balanceKopecks: 0 };
}

export async function listTotalsByCategory(range: Range): Promise<CategoryTotal[]> {
  const { id: userId } = await requireUser();
  const amountKopecks = sql`sum(${transactions.amountKopecks})`.mapWith(Number);
  const rows = await db
    .select({
      categoryId: categories.id,
      type: categories.type,
      defaultKey: categories.defaultKey,
      name: categories.name,
      amountKopecks,
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(inRange(userId, range))
    .groupBy(categories.id)
    .orderBy(desc(amountKopecks), categories.id);

  return rows.map(({ defaultKey, name, ...row }) => ({ ...row, category: { defaultKey, name } }));
}

export async function listSpendingByDay(range: Range): Promise<DaySpending[]> {
  const { id: userId } = await requireUser();
  const amountKopecks = sql`sum(${transactions.amountKopecks})`.mapWith(Number);

  return db
    .select({ day: transactions.occurredOn, amountKopecks })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(inRange(userId, range), eq(categories.type, "expense")))
    .groupBy(transactions.occurredOn)
    .orderBy(transactions.occurredOn);
}

export async function findBiggestExpense(range: Range): Promise<BiggestExpense | undefined> {
  const { id: userId } = await requireUser();
  const [row] = await db
    .select({
      amountKopecks: transactions.amountKopecks,
      defaultKey: categories.defaultKey,
      name: categories.name,
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(inRange(userId, range), eq(categories.type, "expense")))
    // Of equal amounts, the latest
    .orderBy(desc(transactions.amountKopecks), desc(transactions.occurredOn), desc(transactions.id))
    .limit(1);

  return (
    row && {
      amountKopecks: row.amountKopecks,
      category: { defaultKey: row.defaultKey, name: row.name },
    }
  );
}
