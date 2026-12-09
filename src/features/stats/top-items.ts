import type { SpendingItem } from "./spending-item";

// More rows would stretch the card; the smaller categories share one slice
const TOP_COUNT = 5;

// Items come largest first; a rest of one item would only hide it, so it stays in the top
export function topItemsOf(items: SpendingItem[]) {
  if (items.length <= TOP_COUNT + 1) return { top: items, restKopecks: undefined };

  return {
    top: items.slice(0, TOP_COUNT),
    restKopecks: items.slice(TOP_COUNT).reduce((sum, item) => sum + item.amountKopecks, 0),
  };
}
