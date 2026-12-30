"use client";

import { useState, type ReactNode } from "react";

import { AddTransactionContext, type AddFormOpener } from "./add-transaction-context";
import { openKeyboard } from "./keyboard-holder";

// One form for every Add button: it outlives the one that opened it
export function AddTransactionProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [opener, setOpener] = useState<AddFormOpener | null>(null);

  function handleOpen(next: AddFormOpener) {
    // Still inside the tap, but after its other handlers: a menu item's focuses the item
    queueMicrotask(openKeyboard);
    setOpener(next);
    setIsOpen(true);
  }

  return (
    <AddTransactionContext value={{ isOpen, opener, open: handleOpen, onOpenChange: setIsOpen }}>
      {children}
    </AddTransactionContext>
  );
}
