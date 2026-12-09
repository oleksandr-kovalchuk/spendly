"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// The screens with lists of transactions: Overview is the locale's root
const LIST_SEGMENTS = new Set(["", "transactions"]);

// Floats in the corner on desktop; phones have the Add button in the bottom navigation
export function ListScreenAction({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [, , segment = ""] = pathname.split("/");
  if (!LIST_SEGMENTS.has(segment)) return null;

  return <div className="fixed end-6 bottom-6 z-40 hidden lg:block">{children}</div>;
}
