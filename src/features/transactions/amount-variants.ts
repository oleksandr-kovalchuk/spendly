import { cva } from "class-variance-authority";

// Income also has a plus sign, not only color
export const amountVariants = cva("shrink-0 font-semibold tabular-nums", {
  variants: { type: { income: "text-income", expense: "" } },
});
