import type { DefaultCategoryKey } from "@/shared/db/app-constants";

export type CategoryName = { defaultKey: DefaultCategoryKey | null; name: string | null };

type Translate = (key: `defaults.${DefaultCategoryKey}`) => string;

export function categoryLabel(category: CategoryName, t: Translate) {
  return category.name ?? t(`defaults.${category.defaultKey ?? "other"}`);
}
