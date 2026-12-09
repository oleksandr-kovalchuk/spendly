"use client";

import { cva } from "class-variance-authority";
import { ChartBarIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";

import { CATEGORY_TYPES, type CategoryType } from "@/shared/db/app-constants";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";

import { useBreakdownType } from "./breakdown-type-context";
import { SpendingBreakdown } from "./spending-breakdown";
import type { SpendingItem } from "./spending-item";

const TYPE_LABEL_KEYS = { expense: "expenses", income: "income" } as const;
const EMPTY_KEYS = { expense: "noExpenses", income: "noIncome" } as const;

const typeHighlightVariants = cva(
  "rounded-md bg-primary shadow-aurora-sm transition-transform duration-300 ease-out-soft",
  { variants: { type: { expense: "", income: "translate-x-full rtl:-translate-x-full" } } },
);

type CategoryBreakdownProps = {
  breakdown: Record<CategoryType, SpendingItem[]>;
  emptyAction: ReactNode;
  className?: string;
};

export function CategoryBreakdown({ breakdown, emptyAction, className }: CategoryBreakdownProps) {
  const t = useTranslations("Stats");
  const headingId = useId();
  const switchName = useId();
  const { type, onTypeChange } = useBreakdownType();
  const items = breakdown[type];

  return (
    <section aria-labelledby={headingId} className={className}>
      <Card className="h-full">
        <CardHeader>
          <CardTitle>
            <h2 id={headingId}>{t("byCategory")}</h2>
          </CardTitle>
          <CardAction>
            <fieldset>
              <legend className="sr-only">{t("breakdownType")}</legend>
              <div className="relative grid grid-cols-2 rounded-lg bg-muted p-0.5 has-focus-visible:ring-3 has-focus-visible:ring-ring">
                <span aria-hidden="true" className="absolute inset-0.5 grid grid-cols-2">
                  <span className={typeHighlightVariants({ type })} />
                </span>
                {CATEGORY_TYPES.map((value) => (
                  <label
                    key={value}
                    className="relative flex h-8 cursor-pointer items-center justify-center rounded-md px-3 text-sm transition-colors duration-300 has-checked:font-semibold has-checked:text-primary-foreground"
                  >
                    <input
                      type="radio"
                      name={switchName}
                      value={value}
                      checked={type === value}
                      onChange={() => onTypeChange(value)}
                      className="sr-only"
                    />
                    {t(TYPE_LABEL_KEYS[value])}
                  </label>
                ))}
              </div>
            </fieldset>
          </CardAction>
        </CardHeader>
        <CardContent className="grid content-start gap-4">
          {items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChartBarIcon aria-hidden />
                </EmptyMedia>
                <EmptyTitle>{t(EMPTY_KEYS[type])}</EmptyTitle>
              </EmptyHeader>
              <EmptyContent>{emptyAction}</EmptyContent>
            </Empty>
          ) : (
            <SpendingBreakdown
              key={type}
              items={items}
              totalLabel={t(TYPE_LABEL_KEYS[type])}
              listTitle={t(`list.${type}`)}
              labelledBy={headingId}
            />
          )}
        </CardContent>
      </Card>
    </section>
  );
}
