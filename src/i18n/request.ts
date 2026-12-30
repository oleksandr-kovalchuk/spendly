import { hasLocale, type Messages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale } from "next/root-params";

import { routing } from "./routing";

export default getRequestConfig(async () => {
  const requested = await locale();
  const resolved = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const { default: messages } = (await import(`./messages/${resolved}.json`)) as {
    default: Messages;
  };

  return { locale: resolved, messages };
});
