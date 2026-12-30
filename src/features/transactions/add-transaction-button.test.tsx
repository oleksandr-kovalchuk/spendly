// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import en from "@/i18n/messages/en.json";
import { Toaster } from "@/shared/ui/toast";
import { stubMatchMedia } from "@/shared/lib/test-match-media";

import type { addTransaction as addTransactionAction } from "./add-transaction.action";
import type { updateTransaction as updateTransactionAction } from "./update-transaction.action";
import { AddTransactionButton } from "./add-transaction-button";
import { AddTransactionProvider } from "./add-transaction-provider";
import { AddTransactionSheetHost } from "./add-transaction-sheet-host";
import type { CategoryOption } from "./category-option";

const { addTransaction } = vi.hoisted(() => ({
  addTransaction: vi.fn<typeof addTransactionAction>(),
}));
vi.mock("./add-transaction.action", () => ({ addTransaction }));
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

function stubScreen(isDesktop: boolean) {
  stubMatchMedia(() => isDesktop);
}

// Preloads the lazy sheet, so the first test doesn't wait for it
beforeAll(async () => {
  await import("./add-transaction-sheet");
});

beforeEach(() => {
  addTransaction.mockReset();
});

function Screen({ hasButton = true }: { hasButton?: boolean }) {
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <AddTransactionProvider>
        <main tabIndex={-1}>
          {hasButton ? (
            <>
              <AddTransactionButton type="expense" />
              <AddTransactionButton type="income" />
            </>
          ) : null}
        </main>
        <AddTransactionSheetHost defaultDay="2026-03-10" categories={CATEGORIES} />
      </AddTransactionProvider>
      <Toaster regionLabel="Notifications" closeLabel="Close notification" />
    </NextIntlClientProvider>
  );
}

function notifications() {
  return within(screen.getByRole("region", { name: "Notifications" }));
}

function renderButton() {
  const { rerender } = render(<Screen />);

  return { user: userEvent.setup(), rerender };
}

describe.each([
  ["a phone", false],
  ["a desktop", true],
] as const)("on %s", (_screen, isDesktop) => {
  beforeEach(() => {
    stubScreen(isDesktop);
  });

  test.each(["expense", "income"])("the %s form opens with focus on the amount", async (type) => {
    const { user } = renderButton();
    await user.click(screen.getByRole("button", { name: `Add ${type}` }));

    await screen.findByRole("dialog", { name: `New ${type}` });
    await vi.waitFor(() => {
      expect(screen.getByLabelText(/^Amount/)).toHaveFocus();
    });
  });

  test("Add income opens the income form and saves an income", async () => {
    addTransaction.mockResolvedValue({});
    const { user } = renderButton();
    const add = screen.getByRole("button", { name: "Add income" });
    await user.click(add);

    const sheet = await screen.findByRole("dialog", { name: "New income" });
    expect(within(sheet).getByRole("radio", { name: "Salary" })).toBeChecked();
    await user.type(within(sheet).getByLabelText(/^Amount/), "5");
    await user.click(within(sheet).getByRole("button", { name: "Add" }));

    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "New income" })).not.toBeInTheDocument();
    });
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ type: "income" }));
    expect(add).toHaveFocus();
  });

  test("Escape closes the form without saving and focus returns to Add", async () => {
    const { user } = renderButton();
    const add = screen.getByRole("button", { name: "Add expense" });
    await user.click(add);

    const sheet = await screen.findByRole("dialog", { name: "New expense" });
    expect(sheet).toBeVisible();
    await user.type(screen.getByLabelText(/^Amount/), "5");
    await user.keyboard("{Escape}");

    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(add).toHaveFocus();
    expect(addTransaction).not.toHaveBeenCalled();
    expect(notifications().queryByText("Transaction added.")).not.toBeInTheDocument();
  });

  test("the close button closes the form", async () => {
    const { user } = renderButton();
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await user.click(await screen.findByRole("button", { name: "Close" }));

    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Add expense" })).toHaveFocus();
  });

  test("saving closes the form with a toast, and it opens empty again", async () => {
    addTransaction.mockResolvedValue({});
    const { user } = renderButton();
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await user.type(await screen.findByLabelText(/^Amount/), "5");
    await user.click(screen.getByRole("button", { name: "Add" }));

    // A toast is a dialog too
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "New expense" })).not.toBeInTheDocument();
    });
    expect(addTransaction).toHaveBeenCalledOnce();
    expect(await notifications().findByText("Transaction added.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByLabelText(/^Amount/)).toHaveValue("");
  });
});

describe("on a touch screen", () => {
  beforeEach(() => {
    stubMatchMedia((query) => query === "(pointer: coarse)");
  });

  // iOS opens the keyboard only for a focus inside the tap, and closes it once no field has it
  test("a text field has the focus from the tap until the amount takes it", async () => {
    const { user } = renderButton();
    const focused: (Element | null)[] = [];
    const recordFocused = () => focused.push(document.activeElement);
    const startRecording = () => {
      recordFocused();
      document.addEventListener("focusin", recordFocused);
    };
    window.addEventListener("click", () => queueMicrotask(startRecording), { once: true });

    await user.click(screen.getByRole("button", { name: "Add expense" }));
    const amount = await screen.findByLabelText(/^Amount/);
    await vi.waitFor(() => {
      expect(amount).toHaveFocus();
    });
    document.removeEventListener("focusin", recordFocused);

    expect(focused.map((element) => element?.getAttribute("inputmode"))).toEqual([
      "decimal",
      "decimal",
    ]);
    expect(focused.at(-1)).toBe(amount);
    expect(focused[0]).not.toBeInTheDocument();
  });

  test("Escape returns focus to Add", async () => {
    const { user } = renderButton();
    const add = screen.getByRole("button", { name: "Add expense" });
    await user.click(add);
    await vi.waitFor(() => {
      expect(screen.getByLabelText(/^Amount/)).toHaveFocus();
    });
    await user.keyboard("{Escape}");

    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(add).toHaveFocus();
  });
});

test("closing moves focus to the screen when the button that opened the form is gone", async () => {
  stubScreen(false);
  const { user, rerender } = renderButton();
  await user.click(screen.getByRole("button", { name: "Add expense" }));
  await screen.findByRole("dialog", { name: "New expense" });

  // An empty list's button goes away with the first item
  rerender(<Screen hasButton={false} />);
  expect(screen.getByRole("dialog", { name: "New expense" })).toBeVisible();
  await user.keyboard("{Escape}");

  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByRole("main")).toHaveFocus();
});

test("focus moves to the screen when the focused button goes away", async () => {
  stubScreen(false);
  const { user, rerender } = renderButton();
  await user.click(screen.getByRole("button", { name: "Add expense" }));
  await user.keyboard("{Escape}");
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByRole("button", { name: "Add expense" })).toHaveFocus();

  rerender(<Screen hasButton={false} />);
  expect(screen.getByRole("main")).toHaveFocus();
});
