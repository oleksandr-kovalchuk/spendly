import { cva } from "class-variance-authority";
import { cn } from "cn";
import { useFormatter, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useId } from "react";

import { categoryStrokeVariants } from "@/shared/categories/category-look";
import { hryvniasOf, MONEY_FORMAT } from "@/shared/lib/money";

import { donutSegments, RING_LENGTH } from "./donut-segments";
import type { RestSlice, SpendingItem } from "./spending-item";

const RADIUS = 40;
const STROKE = 10;
const VISIBLE_GAP = 1.5;
// A round cap reaches half the stroke past a segment's end, so the gap makes room for two
const CAP = (STROKE / 2 / (2 * Math.PI * RADIUS)) * RING_LENGTH;
const GAP = CAP * 2 + VISIBLE_GAP;
// Wider than an active segment's stroke-12, so the mask doesn't clip it
const MASK_STROKE = STROKE + 4;

const segmentVariants = cva(
  "cursor-pointer fill-none transition-[opacity,stroke-width] duration-500 ease-spring",
  {
    variants: {
      isActive: { true: "stroke-12", false: "" },
      isMuted: { true: "opacity-30", false: "" },
    },
  },
);

type SpendingDonutProps = {
  items: SpendingItem[];
  rest?: RestSlice;
  totalLabel: string;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  onRestClick: () => void;
};

// aria-hidden with mouse-only clicks: the legend and Show all give the same data and actions
export function SpendingDonut({
  items,
  rest,
  totalLabel,
  activeId,
  onActiveChange,
  onRestClick,
}: SpendingDonutProps) {
  const format = useFormatter();
  const locale = useLocale();
  const router = useRouter();
  const maskId = useId();
  const slices = rest ? [...items, rest] : items;
  const total = slices.reduce((sum, slice) => sum + slice.amountKopecks, 0);
  const active = slices.find((slice) => slice.id === activeId);
  const drawKey = slices.map((slice) => `${slice.id}:${slice.amountKopecks}`).join();

  function handleOpen(slice: SpendingItem | RestSlice) {
    if (slice.color === "rest") {
      onRestClick();
      return;
    }
    router.push(
      `/${locale}/transactions?${new URLSearchParams(slice.transactionsQuery).toString()}`,
    );
  }

  return (
    <div
      aria-hidden="true"
      className="relative grid size-44 shrink-0 place-items-center justify-self-center"
    >
      <svg key={drawKey} viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            pathLength={RING_LENGTH}
            fill="none"
            stroke="white"
            strokeWidth={MASK_STROKE}
            className="donut-sweep"
          />
        </mask>
        <g transform="rotate(-90 50 50)" mask={`url(#${maskId})`}>
          {donutSegments(slices, GAP).map(({ item, offset, length }) => (
            <circle
              key={item.id}
              cx="50"
              cy="50"
              r={RADIUS}
              pathLength={RING_LENGTH}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${length} ${RING_LENGTH - length}`}
              strokeDashoffset={-offset}
              className={cn(
                segmentVariants({
                  isActive: active?.id === item.id,
                  isMuted: active !== undefined && active.id !== item.id,
                }),
                categoryStrokeVariants({ color: item.color }),
              )}
              onPointerEnter={() => onActiveChange(item.id)}
              onPointerLeave={() => onActiveChange(null)}
              onClick={() => handleOpen(item)}
            />
          ))}
        </g>
      </svg>
      <div className="grid max-w-26 justify-items-center gap-0.5 text-center">
        <span className="max-w-full truncate text-xs text-muted-foreground">
          {active?.label ?? totalLabel}
        </span>
        <span className="font-semibold tracking-tight tabular-nums">
          {format.number(hryvniasOf(active?.amountKopecks ?? total), MONEY_FORMAT)}
        </span>
      </div>
    </div>
  );
}
