import { expect, test } from "vitest";

import { spendingMoodOf } from "./spending-mood";

test("stays cool while half of the money at hand or less is spent", () => {
  expect(spendingMoodOf(100_000, 0)).toBe(0);
  expect(spendingMoodOf(50_000, 50_000)).toBe(0);
});

test("ignores whether the period had income: daily spending from a big balance stays cool", () => {
  expect(spendingMoodOf(390_000, 10_000)).toBe(0);
});

test("warms in proportion between half and all of the money at hand", () => {
  expect(spendingMoodOf(25_000, 75_000)).toBe(0.5);
});

test("is fully warm once the balance runs out or goes negative", () => {
  expect(spendingMoodOf(0, 100_000)).toBe(1);
  expect(spendingMoodOf(-50_000, 10_000)).toBe(1);
  expect(spendingMoodOf(-1, 0)).toBe(1);
});

test("is cool with neither balance nor spending", () => {
  expect(spendingMoodOf(0, 0)).toBe(0);
});
