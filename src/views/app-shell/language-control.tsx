import { getLocale } from "next-intl/server";
import { Suspense } from "react";

import { OTHER_LOCALE } from "@/features/language-switcher/language-names";
import { LanguageSegments } from "@/features/language-switcher/language-segments";
import { LanguageSwitcher } from "@/features/language-switcher/language-switcher";

// Until the path is known, links to the other language's home
export async function LanguageControl() {
  const target = OTHER_LOCALE[await getLocale()];

  return (
    <Suspense fallback={<LanguageSegments targetHref={`/${target}`} />}>
      <LanguageSwitcher />
    </Suspense>
  );
}
