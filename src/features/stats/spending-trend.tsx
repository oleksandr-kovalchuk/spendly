import { cva } from "class-variance-authority";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { CategoryType } from "@/shared/db/app-constants";
import { hryvniasOf, MONEY_FORMAT } from "@/shared/lib/money";

type SpendingTrendProps = {
  type: CategoryType;
  scope: "month" | "year";
  bars: { key: string; amountKopecks: number; isSelected: boolean }[];
  comparison?: { changeShare: number | undefined; previousKopecks: number; isPartial: boolean };
  biggest?: { amountKopecks: number; label: string };
};

// An empty bar keeps a sliver, so the bars read as a timeline
const MIN_BAR_SHARE = 0.04;

const barVariants = cva("flex-1 rounded-sm", {
  variants: {
    isSelected: { true: "bg-aurora-foreground", false: "bg-aurora-foreground/35" },
  },
});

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
  const money = (kopecks: number) => format.number(hryvniasOf(kopecks), MONEY_FORMAT);
  const maxKopecks = Math.max(1, ...bars.map((bar) => bar.amountKopecks));
  const isAlone = comparison === undefined || biggest === undefined;

  return (
    <div className="grid gap-3">
      {/* A picture of the trend: screen readers get its summary from the tiles */}
      <div aria-hidden="true" className="flex h-20 items-end gap-0.5">
        {bars.map((bar) => (
          <span
            key={bar.key}
            className={barVariants({ isSelected: bar.isSelected })}
            style={{ height: `${Math.max(bar.amountKopecks / maxKopecks, MIN_BAR_SHARE) * 100}%` }}
          />
        ))}
      </div>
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
