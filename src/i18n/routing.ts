import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "uk"],
  defaultLocale: "en",
  // The URL and the browser give the language
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
