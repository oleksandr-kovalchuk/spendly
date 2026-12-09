"use client";

import { useQueryStates } from "nuqs";

import { clampToPeriod, parsePeriod } from "@/features/periods/period";
import { periodSearchParsers } from "@/features/periods/period-search";
import { AddTransactionSheetHost } from "@/features/transactions/add-transaction-sheet-host";
import type { CategoryOption } from "@/features/transactions/category-option";

type AddTransactionSheetForPeriodProps = { today: string; categories: CategoryOption[] };

export function AddTransactionSheetForPeriod({
  today,
  categories,
}: AddTransactionSheetForPeriodProps) {
  const [search] = useQueryStates(periodSearchParsers);
  const defaultDay = clampToPeriod(today, parsePeriod(search, today));

  return <AddTransactionSheetHost defaultDay={defaultDay} categories={categories} />;
}
