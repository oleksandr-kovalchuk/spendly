import { expect, test } from "vitest";

import { spendingMoodOf, spentShareOf } from "./spending-mood";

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

test("the spent share is of the money at hand: the balance plus the period's spending", () => {
  expect(spentShareOf(300_000, 100_000)).toBe(0.25);
});

test("the spent share goes over 1 when the balance is negative", () => {
  expect(spentShareOf(-50_000, 100_000)).toBe(2);
});

test("there is no spent share without money at hand", () => {
  expect(spentShareOf(-100_000, 100_000)).toBeUndefined();
  expect(spentShareOf(0, 0)).toBeUndefined();
});
