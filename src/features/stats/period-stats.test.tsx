// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { expect, test, vi } from "vitest";

import en from "@/i18n/messages/en.json";

import { PeriodStats } from "./period-stats";
import type { SpendingItem } from "./spending-item";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn<(href: string) => void>() }),
}));

const TOTALS = { incomeKopecks: 100_000, expenseKopecks: 0, balanceKopecks: 100_000 };
const SALARY: SpendingItem = {
  id: "salary",
  label: "Salary",
  amountKopecks: 100_000,
  color: "cat5",
  transactionsQuery: { category: "salary" },
};

function renderStats(breakdown: { expense: SpendingItem[]; income: SpendingItem[] }) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PeriodStats
        totals={TOTALS}
        breakdown={breakdown}
        emptyAction={<button type="button">Add transaction</button>}
        trend={{ expense: <p>Expense trend</p>, income: <p>Income trend</p> }}
      />
    </NextIntlClientProvider>,
  );
  return userEvent.setup();
}

function section() {
  return screen.getByRole("region", { name: en.Stats.byCategory });
}

test("shows an empty state with its action instead of the chart without expenses", () => {
  renderStats({ expense: [], income: [SALARY] });

  expect(within(section()).getByRole("radio", { name: en.Stats.expenses })).toBeChecked();
  expect(section()).toHaveTextContent(en.Stats.noExpenses);
  expect(screen.getByRole("button", { name: "Add transaction" })).toBeVisible();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("the income switch shows the income categories", async () => {
  const user = renderStats({ expense: [], income: [SALARY] });

  await user.click(within(section()).getByRole("radio", { name: en.Stats.income }));

  const table = within(section()).getByRole("table", { name: en.Stats.byCategory });
  expect(within(table).getByRole("link", { name: "Salary" })).toBeVisible();
});

test("the income switch shows its own empty state", async () => {
  const user = renderStats({ expense: [], income: [] });

  await user.click(within(section()).getByRole("radio", { name: en.Stats.income }));

  expect(section()).toHaveTextContent(en.Stats.noIncome);
  expect(screen.getByRole("button", { name: "Add transaction" })).toBeVisible();
});

test("the income switch shows the income trend in the totals card", async () => {
  const user = renderStats({ expense: [], income: [SALARY] });

  expect(screen.getByText("Expense trend")).toBeVisible();
  expect(screen.queryByText("Income trend")).not.toBeInTheDocument();

  await user.click(within(section()).getByRole("radio", { name: en.Stats.income }));

  expect(screen.getByText("Income trend")).toBeVisible();
  expect(screen.queryByText("Expense trend")).not.toBeInTheDocument();
});
