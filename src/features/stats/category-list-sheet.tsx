"use client";

import { cn } from "cn";
import { useFormatter, useLocale } from "next-intl";
import Link from "next/link";
import { startTransition } from "react";

import { categorySwatchVariants } from "@/shared/categories/category-look";
import { hryvniasOf, MONEY_FORMAT } from "@/shared/lib/money";
import { ResponsiveSheet } from "@/shared/sheet/responsive-sheet";

import type { SpendingItem } from "./spending-item";

type CategoryListSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus: () => HTMLElement | null;
  title: string;
  items: SpendingItem[];
};

export function CategoryListSheet({
  open,
  onOpenChange,
  finalFocus,
  title,
  items,
}: CategoryListSheetProps) {
  const format = useFormatter();
  const locale = useLocale();
  const total = items.reduce((sum, item) => sum + item.amountKopecks, 0);
  const largest = items[0]?.amountKopecks ?? 0;

  // In the navigation's transition: a close outside it can make React skip the page transition
  function handleNavigate() {
    startTransition(() => onOpenChange(false));
  }

  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} finalFocus={finalFocus} title={title}>
      <ul className="grid gap-1 tabular-nums">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={{ pathname: `/${locale}/transactions`, query: item.transactionsQuery }}
              onClick={handleNavigate}
              className="group grid gap-1.5 rounded-lg px-2 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2.5 shrink-0 rounded-full",
                    categorySwatchVariants({ color: item.color }),
                  )}
                />
                <span className="min-w-0 flex-1 break-words transition-colors group-hover:text-primary">
                  {item.label}
                </span>
                <span className="font-medium whitespace-nowrap">
                  {format.number(hryvniasOf(item.amountKopecks), MONEY_FORMAT)}
                </span>
                <span className="w-14 text-end whitespace-nowrap text-muted-foreground">
                  {format.number(item.amountKopecks / total, {
                    style: "percent",
                    maximumFractionDigits: 1,
                  })}
                </span>
              </span>
              {/* Starts under the label, past the swatch and its gap */}
              <span aria-hidden="true" className="ms-5 h-1.5 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn(
                    "block h-full rounded-full",
                    categorySwatchVariants({ color: item.color }),
                  )}
                  style={{ width: `${(item.amountKopecks / largest) * 100}%` }}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ResponsiveSheet>
  );
}
