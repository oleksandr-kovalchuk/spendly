"use client";

import dynamic from "next/dynamic";

// Only a URL with `edit` needs it
export const LazyEditTransactionSheet = dynamic(
  () => import("./edit-transaction-sheet").then((mod) => mod.EditTransactionSheet),
  { ssr: false },
);
