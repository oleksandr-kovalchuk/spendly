"use client";

import { cva } from "class-variance-authority";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef } from "react";

import { CATEGORY_TYPES, type CategoryType } from "@/shared/db/app-constants";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

import { useAddTransaction } from "./add-transaction-context";

const ICONS = { expense: MinusIcon, income: PlusIcon } as const;

// The same solid colors as the Add buttons: their icons pass 3:1 in both themes
const badgeVariants = cva(
  "flex size-7 shrink-0 items-center justify-center rounded-full text-background",
  { variants: { type: { expense: "bg-expense", income: "bg-income" } } },
);

type Placement = "corner" | "bar";

const triggerVariants = cva("group", {
  variants: {
    placement: {
      corner: "size-14 rounded-2xl shadow-aurora",
      bar: "size-12 rounded-full shadow-aurora-sm",
    },
  },
});

const MENU_ALIGN = { corner: "end", bar: "center" } as const;

// One button for both forms: the form gives focus back to it, since the menu item is gone by then
export function AddTransactionMenu({ placement }: { placement: Placement }) {
  const t = useTranslations("Transactions");
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { open } = useAddTransaction();

  function handleAdd(type: CategoryType) {
    const button = buttonRef.current;
    if (button !== null) open({ id, element: button, type });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            ref={buttonRef}
            size="icon-lg"
            className={triggerVariants({ placement })}
            aria-label={t("form.add.menu")}
          />
        }
      >
        <PlusIcon
          aria-hidden
          className="size-7 duration-300 ease-spring group-data-popup-open:rotate-45 motion-safe:transition-transform"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align={MENU_ALIGN[placement]}
        sideOffset={12}
        className="w-auto p-1.5"
      >
        {CATEGORY_TYPES.map((type) => {
          const Icon = ICONS[type];
          return (
            <DropdownMenuItem
              key={type}
              className="h-11 gap-3 rounded-lg ps-2 pe-4 text-base"
              onClick={() => handleAdd(type)}
            >
              <span className={badgeVariants({ type })}>
                <Icon aria-hidden />
              </span>
              {t(`form.add.${type}`)}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
