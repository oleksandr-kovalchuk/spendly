// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { expect, test, vi } from "vitest";

import en from "@/i18n/messages/en.json";

import { StatsError } from "./stats-error";

test("tells the summary failed and retries on request", async () => {
  const onRetry = vi.fn<() => void>();
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <StatsError onRetry={onRetry} />
    </NextIntlClientProvider>,
  );

  expect(screen.getByRole("alert")).toHaveTextContent(en.Stats.loadFailed);
  await userEvent.click(screen.getByRole("button", { name: en.Stats.retry }));

  expect(onRetry).toHaveBeenCalledOnce();
});
