"use client";

import { useTranslations } from "next-intl";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import type { ReactNode } from "react";

import { Toaster } from "@/shared/ui/toast";

import { ThemeProvider } from "./theme-provider";
import { TimeZoneSync } from "./time-zone-sync";

export function AppProviders({ children }: { children: ReactNode }) {
  const t = useTranslations("Toast");

  return (
    <ThemeProvider>
      <TimeZoneSync />
      <NuqsAdapter>{children}</NuqsAdapter>
      <Toaster regionLabel={t("region")} closeLabel={t("close")} />
    </ThemeProvider>
  );
}
