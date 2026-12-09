import { expect, test } from "vitest";

import type { SpendingItem } from "./spending-item";
import { topItemsOf } from "./top-items";

function itemsOf(count: number): SpendingItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `c${index}`,
    label: `C${index}`,
    amountKopecks: (count - index) * 100,
    color: "cat1",
    transactionsQuery: { category: `c${index}` },
  }));
}

test("keeps every item when one more than the top would be grouped alone", () => {
  const items = itemsOf(6);

  expect(topItemsOf(items)).toStrictEqual({ top: items, restKopecks: undefined });
});

test("sums the items past the top five into the rest", () => {
  const items = itemsOf(8);

  expect(topItemsOf(items)).toStrictEqual({
    top: items.slice(0, 5),
    restKopecks: 300 + 200 + 100,
  });
});
