// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";

import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { AddTransactionProvider } from "@/features/transactions/add-transaction-provider";
import type { CategoryOption } from "@/features/transactions/category-option";
import en from "@/i18n/messages/en.json";
import { stubMatchMedia } from "@/shared/lib/test-match-media";
import type { addTransaction as addTransactionAction } from "@/features/transactions/add-transaction.action";
import type { updateTransaction as updateTransactionAction } from "@/features/transactions/update-transaction.action";

import { AddTransactionSheetForPeriod } from "./add-transaction-sheet-for-period";

vi.mock("@/features/transactions/add-transaction.action", () => ({
  addTransaction: vi.fn<typeof addTransactionAction>(),
}));
vi.mock("@/features/transactions/update-transaction.action", () => ({
  updateTransaction: vi.fn<typeof updateTransactionAction>(),
}));

const TODAY = "2026-03-10";
const CATEGORIES: CategoryOption[] = [
  {
    id: "0198a8c0-0000-7000-8000-000000000001",
    type: "expense",
    defaultKey: "food",
    icon: null,
    label: "Food",
  },
];

// Preloads the lazy sheet, so the first test doesn't wait for it
beforeAll(async () => {
  await import("@/features/transactions/add-transaction-sheet");
});

beforeEach(() => {
  stubMatchMedia(() => true);
});

async function openAddForm(search: string) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <NuqsTestingAdapter searchParams={search}>
        <AddTransactionProvider>
          <AddTransactionButton type="expense" />
          <AddTransactionSheetForPeriod today={TODAY} categories={CATEGORIES} />
        </AddTransactionProvider>
      </NuqsTestingAdapter>
    </NextIntlClientProvider>,
  );
  await userEvent.setup().click(screen.getByRole("button", { name: "Add expense" }));

  const sheet = await screen.findByRole("dialog", { name: "New expense" });
  return within(sheet).getByRole("button", { name: /^Date: / });
}

test("a new transaction is dated today in the current period", async () => {
  expect(await openAddForm("")).toHaveAccessibleName("Date: March 10, 2026");
});

test("a new transaction is dated the past day the screen shows", async () => {
  expect(await openAddForm("?date=2026-03-01")).toHaveAccessibleName("Date: March 1, 2026");
});

test("a new transaction is dated the last day of a past month", async () => {
  expect(await openAddForm("?period=month&date=2026-02-01")).toHaveAccessibleName(
    "Date: February 28, 2026",
  );
});
