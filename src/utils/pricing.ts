import { Coupon, DiscountConfig, MenuItem, ProductVariant } from "../types";

// Applies a percentage/fixed reduction, never returning a negative amount.
export function applyReduction(amount: number, type: "percentage" | "fixed", value: number): number {
  if (type === "percentage") {
    return Math.max(0, amount * (1 - value / 100));
  }
  return Math.max(0, amount - value);
}

export function getActiveDiscount(item: MenuItem): DiscountConfig | null {
  return item.discount && item.discount.isActive ? item.discount : null;
}

// Price of an item after its own discount, optionally for a specific variant.
export function getDiscountedPrice(item: MenuItem, variant?: ProductVariant | null): number {
  const basePrice = variant ? variant.price : item.price;
  const discount = getActiveDiscount(item);
  return discount ? applyReduction(basePrice, discount.type, discount.value) : basePrice;
}

// Amount a coupon subtracts from a subtotal (capped at the subtotal itself).
export function getCouponDiscountAmount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon) return 0;
  return subtotal - applyReduction(subtotal, coupon.type, coupon.value);
}

export function formatPrice(amount: number, fractionDigits = 0): string {
  return amount.toFixed(fractionDigits);
}
