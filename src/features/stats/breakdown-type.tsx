"use client";

import { useState, type ReactNode } from "react";

import type { CategoryType } from "@/shared/db/app-constants";

import { BreakdownTypeContext, useBreakdownType } from "./breakdown-type-context";

// Context, not lifted props: the totals card and its trends stay server components
export function BreakdownTypeProvider({ children }: { children: ReactNode }) {
  const [type, setType] = useState<CategoryType>("expense");

  return (
    <BreakdownTypeContext value={{ type, onTypeChange: setType }}>{children}</BreakdownTypeContext>
  );
}

export function TrendOfType({ trend }: { trend: Record<CategoryType, ReactNode> }) {
  const { type } = useBreakdownType();
  return trend[type];
}
