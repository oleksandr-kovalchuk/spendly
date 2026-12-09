import type { CategoryColor } from "@/shared/categories/category-look";

// Category ids are UUIDs, so this one never matches a category
export const REST_ID = "rest";

export type SpendingItem = {
  id: string;
  label: string;
  amountKopecks: number;
  color: CategoryColor;
  transactionsQuery: Record<string, string>;
};

export type RestSlice = { id: typeof REST_ID; label: string; amountKopecks: number; color: "rest" };
