// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, test } from "vitest";

import en from "@/i18n/messages/en.json";

import { PeriodTotals } from "./period-totals";

function renderTotals(incomeKopecks: number, expenseKopecks: number, balanceKopecks = 0) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PeriodTotals
        incomeKopecks={incomeKopecks}
        expenseKopecks={expenseKopecks}
        balanceKopecks={balanceKopecks}
      />
    </NextIntlClientProvider>,
  );
}

function valueOf(term: string) {
  return screen.getByText(term, { selector: "dt" }).nextElementSibling?.textContent;
}

test("shows income, expenses and the carried-over balance", () => {
  renderTotals(100_000, 50_000, 320_000);

  expect(valueOf(en.Stats.income)).toBe("₴1,000.00");
  expect(valueOf(en.Stats.expenses)).toBe("₴500.00");
  expect(valueOf(en.Stats.balance)).toBe("₴3,200.00");
});

test("shows a negative balance with a minus sign", () => {
  renderTotals(10_000, 25_050, -15_050);

  expect(valueOf(en.Stats.balance)).toBe("-₴150.50");
});

test("shows the share of the money at hand spent, not of the period's income", () => {
  renderTotals(0, 100_000, 300_000);

  expect(screen.getByText("25% of the money at hand spent")).toBeVisible();
});

test("shows a share over 100% when the balance is negative", () => {
  renderTotals(10_000, 100_000, -50_000);

  expect(screen.getByText("200% of the money at hand spent")).toBeVisible();
});

test("shows no share without money at hand", () => {
  renderTotals(0, 100_000, -100_000);

  expect(screen.queryByText(/of the money at hand spent/)).not.toBeInTheDocument();
});
