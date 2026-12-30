"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import { DARK_DEVICE_QUERY, THEME_STORAGE_KEY, isTheme, type Theme } from "@/shared/lib/theme";

import { ThemeContext } from "./use-theme";

const DEFAULT_THEME: Theme = "system";

const listeners = new Set<() => void>();

// For when the browser blocks localStorage
let unsavedTheme: Theme | null = null;

function readTheme() {
  if (unsavedTheme) return unsavedTheme;

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    unsavedTheme = null;
  } catch {
    unsavedTheme = theme;
  }

  // The storage event fires only in other tabs
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function pauseTransitions() {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);

  // The first frame paints the new theme, the second may animate
  requestAnimationFrame(() => requestAnimationFrame(() => style.remove()));
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const isDark = theme === "dark" || (theme === "system" && matchMedia(DARK_DEVICE_QUERY).matches);
  const [added, removed] = isDark ? ["dark", "light"] : ["light", "dark"];
  if (root.classList.contains(added)) return;

  pauseTransitions();
  root.classList.remove(removed);
  root.classList.add(added);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;

    const device = matchMedia(DARK_DEVICE_QUERY);
    const handleChange = () => applyTheme(theme);
    device.addEventListener("change", handleChange);

    return () => device.removeEventListener("change", handleChange);
  }, [theme]);

  return <ThemeContext value={{ theme, setTheme }}>{children}</ThemeContext>;
}
