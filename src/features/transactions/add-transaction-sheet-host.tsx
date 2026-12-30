"use client";

import dynamic from "next/dynamic";

import { useAddTransaction } from "./add-transaction-context";
import type { CategoryOption } from "./category-option";

// Lazy: the JS budget counts every script the page loads
const AddTransactionSheet = dynamic(
  () => import("./add-transaction-sheet").then((mod) => mod.AddTransactionSheet),
  { ssr: false },
);

type AddTransactionSheetHostProps = { defaultDay: string; categories: CategoryOption[] };

// With the opener gone, <main> gets the focus, not the sheet's first control
export function AddTransactionSheetHost({ defaultDay, categories }: AddTransactionSheetHostProps) {
  const { isOpen, opener, onOpenChange } = useAddTransaction();

  function handleFinalFocus() {
    if (opener?.element.isConnected === true) return opener.element;
    document.querySelector("main")?.focus({ preventScroll: true });
    return null;
  }

  if (opener === null) return null;

  return (
    <AddTransactionSheet
      open={isOpen}
      onOpenChange={onOpenChange}
      finalFocus={handleFinalFocus}
      type={opener.type}
      defaultDay={defaultDay}
      categories={categories}
    />
  );
}
