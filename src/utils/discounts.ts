import { DiscountConfig, MenuItem } from "../types";

// A discount is live only while it is flagged active and inside its optional date window
export function isDiscountLive(discount: DiscountConfig | undefined, now: Date = new Date()): boolean {
  if (!discount || !discount.isActive) return false;
  if (discount.endDate && now > new Date(discount.endDate)) return false;
  if (discount.startDate && now < new Date(discount.startDate)) return false;
  return true;
}

// Deactivates discounts that expired or have not started yet
export function applyDiscountExpiry<T extends { discount?: DiscountConfig }>(
  items: T[],
  now: Date = new Date()
): { items: T[]; modified: boolean } {
  let modified = false;

  const updated = items.map((item) => {
    if (!item.discount || !item.discount.isActive) return item;
    if (isDiscountLive(item.discount, now)) return item;

    modified = true;
    return { ...item, discount: { ...item.discount, isActive: false } };
  });

  return { items: updated, modified };
}

export function sortByDisplayOrder<T extends { displayOrder?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
}

export function activeDiscountCount(menu: MenuItem[]): number {
  return menu.filter((item) => item.discount && item.discount.isActive).length;
}
