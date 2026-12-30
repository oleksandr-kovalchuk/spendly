"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// "" is Overview
const LIST_SEGMENTS = new Set(["", "transactions"]);

// Desktop only: phones have it in the bottom navigation
export function ListScreenAction({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [, , segment = ""] = pathname.split("/");
  if (!LIST_SEGMENTS.has(segment)) return null;

  return <div className="fixed end-6 bottom-6 z-40 hidden lg:block">{children}</div>;
}
