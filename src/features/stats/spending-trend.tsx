import { cva } from "class-variance-authority";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

import type { CategoryType } from "@/shared/db/app-constants";
import { hryvniasOf, MONEY_FORMAT } from "@/shared/lib/money";
import type { PeriodDirection } from "@/shared/lib/period-transition";
import { DAY_TIME_ZONE, utcDateOf } from "@/shared/lib/utc-date";

type SpendingTrendProps = {
  type: CategoryType;
  scope: "month" | "year";
  bars: {
    day: string;
    amountKopecks: number;
    isSelected: boolean;
    query: Record<string, string>;
    direction: PeriodDirection | undefined;
  }[];
  comparison?: { changeShare: number | undefined; previousKopecks: number; isPartial: boolean };
  biggest?: { amountKopecks: number; label: string };
};

// An empty bar keeps a sliver, so the bars read as a timeline
const MIN_BAR_SHARE = 0.04;

const BAR_DATE = {
  month: { day: "numeric", month: "long" },
  year: { month: "long", year: "numeric" },
} as const;

// Hovered, only the bar itself is outlined, at its own height
const barVariants = cva(
  "w-full rounded-sm transition-[opacity,box-shadow] group-hover:ring-2 group-hover:ring-aurora-foreground",
  {
    variants: {
      type: { expense: "bg-aurora-expense", income: "bg-aurora-income" },
      isSelected: { true: "", false: "opacity-65 group-hover:opacity-100" },
    },
  },
);

const tileVariants = cva("grid content-start gap-0.5 rounded-2xl glass-on-aurora px-3 py-2.5", {
  variants: { isAlone: { true: "col-span-2", false: "" } },
});

type TileProps = { label: string; note?: string; isAlone: boolean; children: ReactNode };

function Change({ share }: { share: number | undefined }) {
  const t = useTranslations("Stats.trend");
  const format = useFormatter();

  if (share === undefined) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t("noComparison")}</span>
      </>
    );
  }
  return format.number(share, {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 0,
  });
}

function Tile({ label, note, isAlone, children }: TileProps) {
  return (
    <div className={tileVariants({ isAlone })}>
      <dt className="text-sm">{label}</dt>
      <dd className="text-lg font-semibold tracking-tight break-all tabular-nums">{children}</dd>
      {note === undefined ? null : <dd className="text-xs">{note}</dd>}
    </div>
  );
}

export function SpendingTrend({ type, scope, bars, comparison, biggest }: SpendingTrendProps) {
  const t = useTranslations("Stats.trend");
  const format = useFormatter();
  const locale = useLocale();
  const money = (kopecks: number) => format.number(hryvniasOf(kopecks), MONEY_FORMAT);
  const isMarked = bars.some((bar) => !bar.isSelected);
  const maxKopecks = Math.max(1, ...bars.map((bar) => bar.amountKopecks));
  const isAlone = comparison === undefined || biggest === undefined;

  return (
    <div className="grid gap-3">
      <ol aria-label={t(`bars.${type}.${scope}`)} className="flex h-20 gap-0.5">
        {bars.map((bar) => (
          <li key={bar.day} className="flex flex-1">
            <Link
              href={{ pathname: `/${locale}`, query: bar.query }}
              scroll={false}
              transitionTypes={bar.direction ? [bar.direction] : undefined}
              aria-current={isMarked && bar.isSelected ? "date" : undefined}
              className="group flex w-full items-end rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-aurora-foreground"
            >
              <span className="sr-only">
                {t("bar", {
                  date: format.dateTime(utcDateOf(bar.day), {
                    timeZone: DAY_TIME_ZONE,
                    ...BAR_DATE[scope],
                  }),
                  amount: money(bar.amountKopecks),
                })}
              </span>
              <span
                aria-hidden="true"
                className={barVariants({ type, isSelected: bar.isSelected })}
                style={{
                  height: `${Math.max(bar.amountKopecks / maxKopecks, MIN_BAR_SHARE) * 100}%`,
                }}
              />
            </Link>
          </li>
        ))}
      </ol>
      {comparison === undefined && biggest === undefined ? null : (
        <dl className="grid grid-cols-2 gap-2">
          {comparison ? (
            <Tile
              label={t(`compare.${scope}`)}
              note={t(comparison.isPartial ? "samePeriod" : "previous", {
                amount: money(comparison.previousKopecks),
              })}
              isAlone={isAlone}
            >
              <Change share={comparison.changeShare} />
            </Tile>
          ) : null}
          {biggest ? (
            <Tile label={t(`biggest.${type}.${scope}`)} note={biggest.label} isAlone={isAlone}>
              {money(biggest.amountKopecks)}
            </Tile>
          ) : null}
        </dl>
      )}
    </div>
  );
}
