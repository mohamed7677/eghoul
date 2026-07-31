import { CartItem, Coupon, Order } from "../types";

const ORDER_ID_CHARS = "XYZKMR";

export function generateOrderId(random: () => number = Math.random): string {
  const digits = Math.floor(1000 + random() * 9000);
  const char = ORDER_ID_CHARS.charAt(Math.floor(random() * ORDER_ID_CHARS.length));
  return `GHL-${digits}-${char}`;
}

export function sortOrdersByNewest(orders: Order[]): Order[] {
  return [...orders].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function formatOrderItems(items: Pick<CartItem, "name" | "quantity">[]): string {
  return items.map((item) => `${item.quantity}x ${item.name}`).join(", ");
}

export function normalizeCoupon(input: Partial<Coupon> & { code: string }): Coupon {
  return {
    code: input.code.toUpperCase(),
    type: input.type || "percentage",
    value: parseFloat(String(input.value)) || 0,
    minOrder: parseFloat(String(input.minOrder)) || 0,
    isActive: input.isActive !== false,
    description: input.description || ""
  };
}

export type CouponValidation =
  | { status: "success"; coupon: Coupon }
  | { status: "not-found" }
  | { status: "below-minimum"; coupon: Coupon };

export function validateCoupon(
  coupons: Coupon[],
  code: string,
  subtotal: number
): CouponValidation {
  const coupon = coupons.find(
    (c) => c.code.toUpperCase() === code.toUpperCase() && c.isActive
  );
  if (!coupon) return { status: "not-found" };
  if (subtotal < coupon.minOrder) return { status: "below-minimum", coupon };
  return { status: "success", coupon };
}
