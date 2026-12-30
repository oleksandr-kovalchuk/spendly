// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";

import en from "@/i18n/messages/en.json";
import { stubMatchMedia } from "@/shared/lib/test-match-media";

import type { addTransaction as addTransactionAction } from "./add-transaction.action";
import type { updateTransaction as updateTransactionAction } from "./update-transaction.action";
import { AddTransactionMenu } from "./add-transaction-menu";
import { AddTransactionProvider } from "./add-transaction-provider";
import { AddTransactionSheetHost } from "./add-transaction-sheet-host";
import type { CategoryOption } from "./category-option";

vi.mock("./add-transaction.action", () => ({
  addTransaction: vi.fn<typeof addTransactionAction>(),
}));
vi.mock("./update-transaction.action", () => ({
  updateTransaction: vi.fn<typeof updateTransactionAction>(),
}));

const CATEGORIES: CategoryOption[] = [
  {
    id: "0198a8c0-0000-7000-8000-000000000001",
    type: "expense",
    defaultKey: "food",
    icon: null,
    label: "Food",
  },
  {
    id: "0198a8c0-0000-7000-8000-000000000002",
    type: "income",
    defaultKey: "salary",
    icon: null,
    label: "Salary",
  },
];

// Preloads the lazy sheet, so the first test doesn't wait for it
beforeAll(async () => {
  await import("./add-transaction-sheet");
});

beforeEach(() => {
  stubMatchMedia(() => true);
});

function renderMenu() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AddTransactionProvider>
        <main tabIndex={-1}>
          <AddTransactionMenu placement="corner" />
        </main>
        <AddTransactionSheetHost defaultDay="2026-03-10" categories={CATEGORIES} />
      </AddTransactionProvider>
    </NextIntlClientProvider>,
  );
  return userEvent.setup();
}

test("the button offers both forms, and each opens with focus inside it", async () => {
  const user = renderMenu();
  const add = screen.getByRole("button", { name: "Add a transaction" });

  await user.click(add);
  expect(await screen.findByRole("menuitem", { name: "Add expense" })).toBeVisible();
  await user.click(screen.getByRole("menuitem", { name: "Add income" }));

  const sheet = await screen.findByRole("dialog", { name: "New income" });
  await vi.waitFor(() => {
    expect(sheet.contains(document.activeElement)).toBe(true);
  });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("on a touch screen the menu doesn't take the focus back from the form", async () => {
  stubMatchMedia((query) => query === "(pointer: coarse)");
  const user = renderMenu();
  await user.click(screen.getByRole("button", { name: "Add a transaction" }));
  const item = await screen.findByRole("menuitem", { name: "Add expense" });
  const focused: (Element | null)[] = [];
  const recordFocused = () => focused.push(document.activeElement);
  window.addEventListener("click", () => queueMicrotask(recordFocused), { once: true });
  await user.click(item);

  expect(focused.map((element) => element?.getAttribute("inputmode"))).toEqual(["decimal"]);
  await vi.waitFor(() => {
    expect(screen.getByLabelText(/^Amount/)).toHaveFocus();
  });
  await vi.waitFor(() => {
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
  expect(screen.getByLabelText(/^Amount/)).toHaveFocus();
});

test("the keyboard reaches the expense form, and closing it returns focus to the button", async () => {
  const user = renderMenu();
  const add = screen.getByRole("button", { name: "Add a transaction" });
  add.focus();

  await user.keyboard("{Enter}");
  await vi.waitFor(() => {
    expect(screen.getByRole("menuitem", { name: "Add expense" })).toHaveFocus();
  });
  await user.keyboard("{Enter}");
  await screen.findByRole("dialog", { name: "New expense" });
  await user.keyboard("{Escape}");

  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(add).toHaveFocus();
});
