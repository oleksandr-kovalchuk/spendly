// @vitest-environment jsdom
import { runInThisContext } from "node:vm";

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { THEME_SCRIPT } from "@/shared/lib/theme";

import { ThemeProvider } from "./theme-provider";
import { useTheme } from "./use-theme";

const root = document.documentElement;

function stubDevice(isDark: boolean) {
  const device = Object.assign(new EventTarget(), { matches: isDark });
  vi.stubGlobal("matchMedia", () => device);

  return (isNowDark: boolean) => {
    device.matches = isNowDark;
    device.dispatchEvent(new Event("change"));
  };
}

function CurrentTheme() {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <output>{theme}</output>
      <button onClick={() => setTheme("dark")}>Go dark</button>
    </>
  );
}

function renderTheme() {
  render(
    <ThemeProvider>
      <CurrentTheme />
    </ThemeProvider>,
  );

  return userEvent.setup();
}

beforeEach(() => {
  localStorage.clear();
  root.className = "";
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("follows the device when it changes, until a theme is picked", async () => {
  const changeDevice = stubDevice(false);
  const user = renderTheme();
  expect(root).toHaveClass("light", { exact: true });

  changeDevice(true);
  expect(root).toHaveClass("dark", { exact: true });

  await user.click(screen.getByRole("button", { name: "Go dark" }));
  changeDevice(false);
  expect(root).toHaveClass("dark", { exact: true });
});

test("follows a theme picked in another tab", () => {
  stubDevice(false);
  renderTheme();

  localStorage.setItem("theme", "dark");
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: "theme" })));

  expect(screen.getByRole("status")).toHaveTextContent("dark");
  expect(root).toHaveClass("dark", { exact: true });
});

test("treats an unknown stored value as System", () => {
  stubDevice(true);
  localStorage.setItem("theme", "sepia");

  renderTheme();

  expect(screen.getByRole("status")).toHaveTextContent("system");
  expect(root).toHaveClass("dark", { exact: true });
});

test("a picked theme applies while the browser blocks localStorage, and is saved once it can be", async () => {
  stubDevice(false);
  const block = () => {
    throw new DOMException("Blocked", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(block);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(block);
  const user = renderTheme();
  expect(screen.getByRole("status")).toHaveTextContent("system");

  await user.click(screen.getByRole("button", { name: "Go dark" }));

  expect(screen.getByRole("status")).toHaveTextContent("dark");
  expect(root).toHaveClass("dark", { exact: true });

  vi.restoreAllMocks();
  await user.click(screen.getByRole("button", { name: "Go dark" }));
  expect(localStorage.getItem("theme")).toBe("dark");
});

test.each([
  { stored: "dark", isDeviceDark: false, expected: "dark" },
  { stored: "light", isDeviceDark: true, expected: "light" },
  { stored: "system", isDeviceDark: true, expected: "dark" },
  { stored: null, isDeviceDark: true, expected: "dark" },
  { stored: null, isDeviceDark: false, expected: "light" },
])(
  "before React, a stored $stored on a dark device ($isDeviceDark) gives $expected",
  ({ stored, isDeviceDark, expected }) => {
    stubDevice(isDeviceDark);
    if (stored) localStorage.setItem("theme", stored);

    // A <script> in jsdom wouldn't see Vitest's stubs
    runInThisContext(THEME_SCRIPT);

    expect(root).toHaveClass(expected, { exact: true });
  },
);
