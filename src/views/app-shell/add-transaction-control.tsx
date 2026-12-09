import { cva } from "class-variance-authority";
import { cache, Suspense, type ComponentProps } from "react";

import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { AddTransactionMenu } from "@/features/transactions/add-transaction-menu";
import { CATEGORY_TYPES } from "@/shared/db/app-constants";
import { Skeleton } from "@/shared/ui/skeleton";

import { AddTransactionSheetForPeriod } from "./add-transaction-sheet-for-period";
import { getCategoryOptions, getToday } from "./screen-data";

const menuSkeletonVariants = cva("", {
  variants: { placement: { corner: "size-14 rounded-2xl", bar: "size-12 rounded-full" } },
});

// Shared by the form and every Add button: the buttons wait for it, so a tap opens a ready form
const getAddFormData = cache(async () => {
  const [today, categories] = await Promise.all([getToday(), getCategoryOptions()]);
  return { today, categories };
});

async function AddTransaction() {
  await getAddFormData();

  return CATEGORY_TYPES.map((type) => <AddTransactionButton key={type} type={type} />);
}

type MenuPlacement = ComponentProps<typeof AddTransactionMenu>["placement"];

async function AddTransactionMenuData({ placement }: { placement: MenuPlacement }) {
  await getAddFormData();

  return <AddTransactionMenu placement={placement} />;
}

async function AddTransactionSheetData() {
  const { today, categories } = await getAddFormData();

  return <AddTransactionSheetForPeriod today={today} categories={categories} />;
}

export function AddTransactionControl() {
  return (
    <div className="flex justify-center gap-2">
      <Suspense
        fallback={CATEGORY_TYPES.map((type) => (
          <Skeleton key={type} className="size-11 rounded-full" />
        ))}
      >
        <AddTransaction />
      </Suspense>
    </div>
  );
}

export function AddTransactionMenuControl({ placement }: { placement: MenuPlacement }) {
  return (
    <Suspense fallback={<Skeleton className={menuSkeletonVariants({ placement })} />}>
      <AddTransactionMenuData placement={placement} />
    </Suspense>
  );
}

export function AddTransactionSheetSection() {
  return (
    <Suspense fallback={null}>
      <AddTransactionSheetData />
    </Suspense>
  );
}
