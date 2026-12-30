"use client";

import { createContext, use } from "react";

import type { CategoryType } from "@/shared/db/app-constants";

// `id` marks the expanded button, `element` gets the focus back
export type AddFormOpener = { id: string; element: HTMLElement; type: CategoryType };

type AddTransactionState = {
  isOpen: boolean;
  opener: AddFormOpener | null;
  open: (opener: AddFormOpener) => void;
  onOpenChange: (open: boolean) => void;
};

export const AddTransactionContext = createContext<AddTransactionState | null>(null);

export function useAddTransaction() {
  const state = use(AddTransactionContext);
  if (!state) throw new Error("useAddTransaction needs an AddTransactionProvider");
  return state;
}
