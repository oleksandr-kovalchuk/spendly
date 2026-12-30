"use client";

import dynamic from "next/dynamic";

// Only a swiped-open row needs it
export const LazyDeleteTransactionButton = dynamic(
  () => import("./delete-transaction-button").then((mod) => mod.DeleteTransactionButton),
  { ssr: false },
);
