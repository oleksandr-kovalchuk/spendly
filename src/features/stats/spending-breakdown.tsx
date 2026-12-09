"use client";

import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";

import { Button } from "@/shared/ui/button";

import { SpendingDonut } from "./spending-donut";
import { REST_ID, type RestSlice, type SpendingItem } from "./spending-item";
import { SpendingLegend } from "./spending-legend";
import { topItemsOf } from "./top-items";

// Loads on the first open: the budget check counts every script the page loads, even after paint
const CategoryListSheet = dynamic(
  () => import("./category-list-sheet").then((mod) => mod.CategoryListSheet),
  { ssr: false },
);

type ListStatus = "unopened" | "open" | "closed";

type SpendingBreakdownProps = {
  items: SpendingItem[];
  totalLabel: string;
  listTitle: string;
  labelledBy: string;
};

export function SpendingBreakdown({
  items,
  totalLabel,
  listTitle,
  labelledBy,
}: SpendingBreakdownProps) {
  const t = useTranslations("Stats");
  const showAllRef = useRef<HTMLButtonElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [listStatus, setListStatus] = useState<ListStatus>("unopened");
  const { top, restKopecks } = topItemsOf(items);
  const rest: RestSlice | undefined =
    restKopecks === undefined
      ? undefined
      : { id: REST_ID, label: t("others"), amountKopecks: restKopecks, color: "rest" };

  function handleShowAll() {
    setListStatus("open");
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-5">
        <SpendingDonut
          items={top}
          rest={rest}
          totalLabel={totalLabel}
          activeId={activeId}
          onActiveChange={setActiveId}
          onRestClick={handleShowAll}
        />
        <SpendingLegend
          items={top}
          rest={rest}
          labelledBy={labelledBy}
          activeId={activeId}
          onActiveChange={setActiveId}
        />
      </div>
      {rest ? (
        <Button
          ref={showAllRef}
          variant="ghost"
          size="sm"
          className="justify-self-center"
          aria-haspopup="dialog"
          onClick={handleShowAll}
        >
          {t("showAll", { count: items.length })}
          <ChevronRightIcon aria-hidden className="rtl:rotate-180" />
        </Button>
      ) : null}
      {listStatus === "unopened" ? null : (
        <CategoryListSheet
          open={listStatus === "open"}
          onOpenChange={(open) => setListStatus(open ? "open" : "closed")}
          finalFocus={() => showAllRef.current}
          title={listTitle}
          items={items}
        />
      )}
    </div>
  );
}
