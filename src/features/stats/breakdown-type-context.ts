import { createContext, use } from "react";

import type { CategoryType } from "@/shared/db/app-constants";

type BreakdownTypeState = { type: CategoryType; onTypeChange: (type: CategoryType) => void };

export const BreakdownTypeContext = createContext<BreakdownTypeState | null>(null);

export function useBreakdownType() {
  const value = use(BreakdownTypeContext);
  if (!value) throw new Error("useBreakdownType is used outside BreakdownTypeProvider");
  return value;
}
