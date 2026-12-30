import type { SpendingItem } from "./spending-item";

const TOP_COUNT = 5;

// A rest of one item would only hide it
export function topItemsOf(items: SpendingItem[]) {
  if (items.length <= TOP_COUNT + 1) return { top: items, restKopecks: undefined };

  return {
    top: items.slice(0, TOP_COUNT),
    restKopecks: items.slice(TOP_COUNT).reduce((sum, item) => sum + item.amountKopecks, 0),
  };
}
