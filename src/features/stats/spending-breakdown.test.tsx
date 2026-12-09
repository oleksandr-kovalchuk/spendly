// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";

import en from "@/i18n/messages/en.json";
import { stubMatchMedia } from "@/shared/lib/test-match-media";

import { SpendingBreakdown } from "./spending-breakdown";
import type { SpendingItem } from "./spending-item";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// The sheet loads lazily: a first import here keeps the first test from waiting on the transform
beforeAll(async () => {
  await import("./category-list-sheet");
});

beforeEach(() => {
  push.mockReset();
  stubMatchMedia(() => true);
});

const ITEMS: SpendingItem[] = [
  {
    id: "food",
    label: "Food",
    amountKopecks: 30_000,
    color: "cat3",
    transactionsQuery: { category: "food" },
  },
  {
    id: "transport",
    label: "Transport",
    amountKopecks: 20_000,
    color: "cat2",
    transactionsQuery: { category: "transport" },
  },
];

const MANY: SpendingItem[] = Array.from({ length: 8 }, (_, index) => ({
  id: `c${index}`,
  label: `Category ${index + 1}`,
  amountKopecks: (8 - index) * 100,
  color: "cat1",
  transactionsQuery: { category: `c${index}` },
}));

function renderBreakdown(items = ITEMS, totalLabel = en.Stats.expenses) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <h2 id="spending">Spending</h2>
      <SpendingBreakdown
        items={items}
        totalLabel={totalLabel}
        listTitle={en.Stats.list.expense}
        labelledBy="spending"
      />
    </NextIntlClientProvider>,
  );
  return userEvent.setup();
}

function rowNames() {
  const table = screen.getByRole("table", { name: "Spending" });
  return within(table)
    .getAllByRole("rowheader")
    .map((header) => header.textContent);
}

function chartMiddle() {
  const table = screen.getByRole("table", { name: "Spending" });
  return [...document.querySelectorAll('[aria-hidden="true"] span')]
    .filter((span) => !table.contains(span))
    .map((span) => span.textContent);
}

test("the chart's middle shows the total spent", () => {
  renderBreakdown();

  expect(chartMiddle()).toEqual([en.Stats.expenses, "₴500.00"]);
});

test("hovering a category in the legend shows it in the chart's middle until the pointer leaves", async () => {
  const user = renderBreakdown();

  await user.hover(screen.getByRole("row", { name: /Transport/ }));
  expect(chartMiddle()).toEqual(["Transport", "₴200.00"]);

  await user.unhover(screen.getByRole("row", { name: /Transport/ }));
  expect(chartMiddle()).toEqual([en.Stats.expenses, "₴500.00"]);
});

test("a segment of the chart opens its category's transactions", async () => {
  const user = renderBreakdown();
  // The chart is aria-hidden: no role query reaches it
  const [food] = document.querySelectorAll("svg g circle");
  if (!food) throw new Error("The chart has no segments");

  await user.click(food);

  expect(push).toHaveBeenCalledWith("/en/transactions?category=food");
});

test("the chart's middle names income for the income categories", () => {
  renderBreakdown(ITEMS, en.Stats.income);

  expect(chartMiddle()).toEqual([en.Stats.income, "₴500.00"]);
});

test("categories past the top five stay grouped, and Show all lists every one in a sheet", async () => {
  const user = renderBreakdown(MANY);

  expect(rowNames()).toEqual([
    "Category 1",
    "Category 2",
    "Category 3",
    "Category 4",
    "Category 5",
    en.Stats.others,
  ]);
  expect(screen.getByRole("row", { name: new RegExp(en.Stats.others) })).toHaveTextContent(
    /₴6\.00.*16\.7%/,
  );
  expect(chartMiddle()).toEqual([en.Stats.expenses, "₴36.00"]);
  expect(document.querySelectorAll("svg g circle")).toHaveLength(6);

  const showAll = screen.getByRole("button", { name: "Show all (8)" });
  expect(showAll).toHaveAttribute("aria-haspopup", "dialog");
  await user.click(showAll);

  const sheet = await screen.findByRole("dialog", { name: en.Stats.list.expense });
  const links = within(sheet).getAllByRole("link");
  expect(links).toHaveLength(8);
  expect(links[0]).toHaveTextContent(/Category 1.*₴8\.00.*22\.2%/);
  expect(links[0]).toHaveAttribute("href", "/en/transactions?category=c0");
  expect(links[7]).toHaveTextContent(/Category 8.*₴1\.00.*2\.8%/);
  await user.keyboard("{Escape}");
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(showAll).toHaveFocus();
  // The card keeps its height
  expect(rowNames()).toHaveLength(6);
});

test("the chart's grouped slice opens the sheet", async () => {
  const user = renderBreakdown(MANY);
  const rest = [...document.querySelectorAll("svg g circle")].at(-1);
  if (!rest) throw new Error("The chart has no segments");

  await user.click(rest);

  expect(await screen.findByRole("dialog", { name: en.Stats.list.expense })).toBeVisible();
  expect(push).not.toHaveBeenCalled();
});

test("a few categories need no toggle", () => {
  renderBreakdown();

  expect(screen.queryByRole("button", { name: /^Show/ })).not.toBeInTheDocument();
});
