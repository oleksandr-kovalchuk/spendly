import { describe, expect, test } from "vitest";

import { periodOf } from "@/features/periods/period";
import { PERIOD_EARLIER, PERIOD_LATER } from "@/shared/lib/period-transition";

import {
  changeShareOf,
  comparisonOf,
  spendingBarsOf,
  spendingComparisonOf,
  spendingIn,
  trendScopeOf,
} from "./spending-trend";

describe("trend scope", () => {
  test("is the month of a day or a week", () => {
    expect(trendScopeOf(periodOf("day", "2026-03-18"))).toEqual(periodOf("month", "2026-03-18"));
    expect(trendScopeOf(periodOf("week", "2026-03-31"))).toEqual(periodOf("month", "2026-03-30"));
  });

  test("is a month or a year itself", () => {
    expect(trendScopeOf(periodOf("month", "2026-03-18"))).toEqual(periodOf("month", "2026-03-18"));
    expect(trendScopeOf(periodOf("year", "2026-03-18"))).toEqual(periodOf("year", "2026-03-18"));
  });
});

describe("comparison", () => {
  test("of the current month is up to today against as many days of the last one", () => {
    expect(comparisonOf(periodOf("month", "2026-03-01"), "2026-03-18")).toEqual({
      current: { from: "2026-03-01", to: "2026-03-18" },
      previous: { from: "2026-02-01", to: "2026-02-18" },
      isPartial: true,
    });
  });

  test("stops at the end of a shorter last month", () => {
    expect(comparisonOf(periodOf("month", "2026-03-01"), "2026-03-31")).toEqual({
      current: { from: "2026-03-01", to: "2026-03-31" },
      previous: { from: "2026-02-01", to: "2026-02-28" },
      isPartial: false,
    });
  });

  test("of a past month or year is whole", () => {
    expect(comparisonOf(periodOf("month", "2026-01-10"), "2026-03-18")).toEqual({
      current: { from: "2026-01-01", to: "2026-01-31" },
      previous: { from: "2025-12-01", to: "2025-12-31" },
      isPartial: false,
    });
    expect(comparisonOf(periodOf("year", "2025-06-01"), "2026-03-18")).toEqual({
      current: { from: "2025-01-01", to: "2025-12-31" },
      previous: { from: "2024-01-01", to: "2024-12-31" },
      isPartial: false,
    });
  });

  test("keeps the date across a leap year, or takes the month's last day", () => {
    expect(comparisonOf(periodOf("year", "2025-03-01"), "2025-03-01")?.previous).toEqual({
      from: "2024-01-01",
      to: "2024-03-01",
    });
    expect(comparisonOf(periodOf("year", "2024-02-29"), "2024-02-29")?.previous).toEqual({
      from: "2023-01-01",
      to: "2023-02-28",
    });
  });

  test("of the current year is up to today against the same days of the last one", () => {
    expect(comparisonOf(periodOf("year", "2026-03-18"), "2026-03-18")).toEqual({
      current: { from: "2026-01-01", to: "2026-03-18" },
      previous: { from: "2025-01-01", to: "2025-03-18" },
      isPartial: true,
    });
  });

  test("is missing for a future month and before the first supported year", () => {
    expect(comparisonOf(periodOf("month", "2026-04-01"), "2026-03-18")).toBeUndefined();
    expect(comparisonOf(periodOf("month", "0001-01-15"), "2026-03-18")).toBeUndefined();
  });
});

describe("change share", () => {
  test("is the change from the previous amount", () => {
    expect(changeShareOf(115, 100)).toBeCloseTo(0.15);
    expect(changeShareOf(50, 100)).toBeCloseTo(-0.5);
  });

  test("is missing without a previous amount", () => {
    expect(changeShareOf(100, 0)).toBeUndefined();
  });
});

test("spending in a range sums its days, both ends included", () => {
  const spending = [
    { day: "2026-02-28", amountKopecks: 1 },
    { day: "2026-03-01", amountKopecks: 10 },
    { day: "2026-03-18", amountKopecks: 100 },
    { day: "2026-03-19", amountKopecks: 1000 },
  ];

  expect(spendingIn(spending, { from: "2026-03-01", to: "2026-03-18" })).toBe(110);
});

describe("spending comparison", () => {
  const comparison = {
    current: { from: "2026-03-01", to: "2026-03-18" },
    previous: { from: "2026-02-01", to: "2026-02-18" },
    isPartial: true,
  };

  test("compares the same dates and leaves out the days after them", () => {
    expect(
      spendingComparisonOf(
        comparison,
        [{ day: "2026-03-05", amountKopecks: 230 }],
        [
          { day: "2026-02-10", amountKopecks: 200 },
          { day: "2026-02-25", amountKopecks: 500 },
        ],
      ),
    ).toEqual({ changeShare: expect.closeTo(0.15), previousKopecks: 200, isPartial: true });
  });

  test("has no change without expenses before", () => {
    expect(
      spendingComparisonOf(comparison, [{ day: "2026-03-05", amountKopecks: 230 }], []),
    ).toEqual({ changeShare: undefined, previousKopecks: 0, isPartial: true });
  });

  test("is missing while neither range has expenses", () => {
    expect(
      spendingComparisonOf(comparison, [], [{ day: "2026-02-25", amountKopecks: 500 }]),
    ).toBeUndefined();
  });
});

describe("spending bars", () => {
  const spending = [
    { day: "2026-03-02", amountKopecks: 100 },
    { day: "2026-03-18", amountKopecks: 300 },
  ];

  test("are one per day of a month, empty days included, mark the shown days and open their day", () => {
    const bars = spendingBarsOf(
      periodOf("month", "2026-03-18"),
      periodOf("week", "2026-03-18"),
      spending,
      "2026-03-18",
    );

    expect(bars).toHaveLength(31);
    expect(bars[1]).toEqual({
      day: "2026-03-02",
      amountKopecks: 100,
      isSelected: false,
      query: { date: "2026-03-02" },
      direction: PERIOD_EARLIER,
    });
    expect(bars[15]).toEqual({
      day: "2026-03-16",
      amountKopecks: 0,
      isSelected: true,
      query: { date: "2026-03-16" },
      direction: undefined,
    });
    expect(bars[17]).toEqual({
      day: "2026-03-18",
      amountKopecks: 300,
      isSelected: true,
      query: {},
      direction: undefined,
    });
    expect(bars[22]).toEqual({
      day: "2026-03-23",
      amountKopecks: 0,
      isSelected: false,
      query: { date: "2026-03-23" },
      direction: PERIOD_LATER,
    });
  });

  test("are one per month of a year and open their month", () => {
    const year = periodOf("year", "2026-03-18");
    const bars = spendingBarsOf(
      year,
      year,
      [...spending, { day: "2026-12-31", amountKopecks: 50 }],
      "2026-03-18",
    );

    expect(bars).toHaveLength(12);
    expect(bars[2]).toEqual({
      day: "2026-03-01",
      amountKopecks: 400,
      isSelected: true,
      query: { period: "month" },
      direction: undefined,
    });
    expect(bars[11]).toEqual({
      day: "2026-12-01",
      amountKopecks: 50,
      isSelected: true,
      query: { period: "month", date: "2026-12-01" },
      direction: undefined,
    });
  });
});
