import * as z from "zod/mini";

import {
  CATEGORY_ICON_KEYS,
  CATEGORY_TYPES,
  MAX_CATEGORY_NAME_LENGTH,
} from "@/shared/db/app-constants";

const categoryNameSchema = z.object({
  name: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, "nameRequired"),
      z.maxLength(MAX_CATEGORY_NAME_LENGTH, "nameTooLong"),
    ),
});

export const ownCategorySchema = z.extend(categoryNameSchema, {
  icon: z.enum(CATEGORY_ICON_KEYS),
});

export const createCategorySchema = z.extend(ownCategorySchema, { type: z.enum(CATEGORY_TYPES) });

// The type never changes; an icon for a default category is ignored
export const updateCategorySchema = z.extend(categoryNameSchema, {
  id: z.uuid(),
  icon: z.optional(z.enum(CATEGORY_ICON_KEYS)),
});

export const deleteCategorySchema = z.object({ id: z.uuid() });

export type OwnCategoryValues = z.infer<typeof ownCategorySchema>;
