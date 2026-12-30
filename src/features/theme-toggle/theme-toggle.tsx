"use client";

import { cva } from "class-variance-authority";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useSyncExternalStore } from "react";

import { useTheme } from "@/shared/providers/use-theme";
import { Skeleton } from "@/shared/ui/skeleton";

import { revealTheme } from "./reveal-theme";

const THEMES = [
  { value: "light", icon: SunIcon },
  { value: "dark", icon: MoonIcon },
  { value: "system", icon: MonitorIcon },
] as const;

type Size = "compact" | "labeled";

const subscribe = () => () => {};

const groupVariants = cva(
  "inline-flex shrink-0 items-center rounded-full border border-border bg-muted p-px",
  { variants: { size: { compact: "h-7", labeled: "h-10 p-0.5" } } },
);

const optionVariants = cva(
  "inline-flex h-full cursor-pointer items-center justify-center gap-2 rounded-full font-medium text-foreground transition-colors hover:bg-accent has-checked:bg-primary has-checked:text-primary-foreground has-checked:hover:bg-primary has-focus-visible:ring-3 has-focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      size: {
        compact: "w-8",
        labeled: "px-2.5 text-sm @sm:px-3 [&_svg]:hidden @sm:[&_svg]:block",
      },
    },
  },
);

const textVariants = cva("", { variants: { size: { compact: "sr-only", labeled: "" } } });

const skeletonVariants = cva("rounded-full", {
  variants: { size: { compact: "h-7 w-26", labeled: "h-10 w-72" } },
});

export function ThemeToggle({ size = "compact" }: { size?: Size }) {
  const t = useTranslations("Header");
  const name = useId();
  const { theme, setTheme } = useTheme();
  // The server doesn't know the stored theme
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!isHydrated) {
    return <Skeleton className={skeletonVariants({ size })} />;
  }

  return (
    <fieldset className={groupVariants({ size })}>
      <legend className="sr-only">{t("theme")}</legend>
      {THEMES.map(({ value, icon: Icon }) => (
        <label key={value} className={optionVariants({ size })}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={theme === value}
            onChange={(event) =>
              revealTheme(event.currentTarget.parentElement ?? event.currentTarget, () =>
                setTheme(value),
              )
            }
            className="sr-only"
          />
          <Icon aria-hidden />
          <span className={textVariants({ size })}>{t(`themes.${value}`)}</span>
        </label>
      ))}
    </fieldset>
  );
}
