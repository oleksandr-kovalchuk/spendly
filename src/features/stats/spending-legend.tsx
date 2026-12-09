import { cva } from "class-variance-authority";
import { cn } from "cn";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

import { categorySwatchVariants } from "@/shared/categories/category-look";
import { hryvniasOf, MONEY_FORMAT } from "@/shared/lib/money";

import type { RestSlice, SpendingItem } from "./spending-item";

type Slice = SpendingItem | RestSlice;

type SpendingLegendProps = {
  items: SpendingItem[];
  rest?: RestSlice;
  labelledBy: string;
  activeId?: string | null;
  onActiveChange?: (id: string | null) => void;
};

const swatchVariants = cva("size-2.5 shrink-0 rounded-full transition-transform duration-200", {
  variants: { isActive: { true: "scale-150", false: "" } },
});

const rowVariants = cva("relative", {
  variants: { isActive: { true: "text-primary", false: "" } },
});

const shareVariants = cva("w-16 py-1 ps-3 text-end whitespace-nowrap transition-colors", {
  variants: { isActive: { true: "text-primary", false: "text-muted-foreground" } },
});

function Swatch({ color, isActive }: { color: Slice["color"]; isActive: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(swatchVariants({ isActive }), categorySwatchVariants({ color }))}
    />
  );
}

type LegendRowProps = {
  slice: Slice;
  total: number;
  isActive: boolean;
  onActiveChange?: (id: string | null) => void;
  children: ReactNode;
};

function LegendRow({ slice, total, isActive, onActiveChange, children }: LegendRowProps) {
  const format = useFormatter();

  return (
    <tr
      className={rowVariants({ isActive })}
      onPointerEnter={() => onActiveChange?.(slice.id)}
      onPointerLeave={() => onActiveChange?.(null)}
    >
      <th scope="row" className="py-1.5 text-start font-normal break-words">
        {children}
      </th>
      <td className="py-1 ps-4 text-end font-medium whitespace-nowrap transition-colors">
        {format.number(hryvniasOf(slice.amountKopecks), MONEY_FORMAT)}
      </td>
      <td className={shareVariants({ isActive })}>
        {format.number(slice.amountKopecks / total, {
          style: "percent",
          maximumFractionDigits: 1,
        })}
      </td>
    </tr>
  );
}

export function SpendingLegend({
  items,
  rest,
  labelledBy,
  activeId = null,
  onActiveChange,
}: SpendingLegendProps) {
  const t = useTranslations("Stats");
  const locale = useLocale();
  const total = items.reduce((sum, item) => sum + item.amountKopecks, rest?.amountKopecks ?? 0);

  return (
    <table aria-labelledby={labelledBy} className="w-full self-start tabular-nums">
      <thead className="sr-only">
        <tr>
          <th scope="col">{t("legend.category")}</th>
          <th scope="col">{t("legend.amount")}</th>
          <th scope="col">{t("legend.share")}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <LegendRow
            key={item.id}
            slice={item}
            total={total}
            isActive={item.id === activeId}
            onActiveChange={onActiveChange}
          >
            <Link
              href={{ pathname: `/${locale}/transactions`, query: item.transactionsQuery }}
              className="flex items-center gap-2.5 transition-colors outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring"
            >
              <Swatch color={item.color} isActive={item.id === activeId} />
              {item.label}
            </Link>
          </LegendRow>
        ))}
        {rest ? (
          <LegendRow
            slice={rest}
            total={total}
            isActive={rest.id === activeId}
            onActiveChange={onActiveChange}
          >
            <span className="flex items-center gap-2.5">
              <Swatch color={rest.color} isActive={rest.id === activeId} />
              {rest.label}
            </span>
          </LegendRow>
        ) : null}
      </tbody>
    </table>
  );
}
