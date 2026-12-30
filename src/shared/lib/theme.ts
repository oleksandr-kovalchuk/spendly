export const THEME_STORAGE_KEY = "theme";
export const DARK_DEVICE_QUERY = "(prefers-color-scheme: dark)";

const THEMES = ["light", "dark", "system"] as const;

export type Theme = (typeof THEMES)[number];

export function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value);
}

// Runs before the first paint; localStorage throws when site data is blocked
export const THEME_SCRIPT = `(() => {
  let theme = null;
  try { theme = localStorage.getItem("${THEME_STORAGE_KEY}"); } catch {}
  const isDark = theme === "dark" || (theme !== "light" && matchMedia("${DARK_DEVICE_QUERY}").matches);
  document.documentElement.classList.add(isDark ? "dark" : "light");
})()`;
