import { CartItem, Coupon, MenuItem, ProductVariant } from "../types";

export const DELIVERY_FEE = 40.0;

export type DineInType = "dine-in" | "delivery";

// Active price of a menu item, taking the selected variant and any live discount into account
export function calculateItemPrice(item: MenuItem, variant: ProductVariant | null): number {
  const basePrice = variant ? variant.price : item.price;
  const discount = item.discount;
  if (!discount || !discount.isActive) return basePrice;

  if (discount.type === "percentage") {
    return basePrice * (1 - discount.value / 100);
  }
  return Math.max(0, basePrice - discount.value);
}

export function calculateSubtotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function calculateDineInFee(dineInType: DineInType): number {
  return dineInType === "delivery" ? DELIVERY_FEE : 0;
}

export function calculateDiscountAmount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon) return 0;
  if (coupon.type === "percentage") {
    return (subtotal * coupon.value) / 100;
  }
  return Math.min(coupon.value, subtotal);
}

export function calculateTotalPrice(
  cart: CartItem[],
  coupon: Coupon | null,
  dineInType: DineInType
): number {
  const subtotal = calculateSubtotal(cart);
  return Math.max(0, subtotal - calculateDiscountAmount(coupon, subtotal) + calculateDineInFee(dineInType));
}

// Cart lines are keyed by their full customization so identical customizations stack
export function buildCartItemId(
  menuItemId: string,
  variantId: string | null,
  bunType: string,
  temperature: string,
  comments: string = ""
): string {
  return `${menuItemId}-${variantId || "standard"}-${bunType}-${temperature}-${comments.replace(/\s+/g, "-")}`;
}

export function changeCartItemQuantity(
  cart: CartItem[],
  id: string,
  change: number
): { cart: CartItem[]; removed: boolean } {
  const index = cart.findIndex((item) => item.id === id);
  if (index === -1) return { cart, removed: false };

  const updated = [...cart];
  const newQuantity = updated[index].quantity + change;

  if (newQuantity <= 0) {
    updated.splice(index, 1);
    return { cart: updated, removed: true };
  }

  updated[index] = { ...updated[index], quantity: newQuantity };
  return { cart: updated, removed: false };
}
