import { describe, expect, it } from "vitest";
import {
  formatOrderItems,
  generateOrderId,
  normalizeCoupon,
  sortOrdersByNewest,
  validateCoupon
} from "./orders";
import { Coupon, Order } from "../types";

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    orderId: "GHL-1234-X",
    name: "Ghoul",
    phone: "01000000000",
    address: "Dine In / Pick Up",
    items: [],
    extras: [],
    totalPrice: 100,
    timestamp: "2026-07-30T10:00:00.000Z",
    status: "New",
    ...overrides
  };
}

describe("generateOrderId", () => {
  it("uses the GHL-<4 digits>-<letter> format", () => {
    expect(generateOrderId()).toMatch(/^GHL-\d{4}-[XYZKMR]$/);
  });

  it("is deterministic for a given random source", () => {
    expect(generateOrderId(() => 0)).toBe("GHL-1000-X");
    expect(generateOrderId(() => 0.999999)).toBe("GHL-9999-R");
  });
});

describe("sortOrdersByNewest", () => {
  it("puts the most recent order first without mutating the input", () => {
    const orders = [
      makeOrder({ orderId: "old", timestamp: "2026-07-01T00:00:00.000Z" }),
      makeOrder({ orderId: "new", timestamp: "2026-07-30T00:00:00.000Z" })
    ];
    expect(sortOrdersByNewest(orders).map((o) => o.orderId)).toEqual(["new", "old"]);
    expect(orders[0].orderId).toBe("old");
  });
});

describe("formatOrderItems", () => {
  it("renders quantity and name pairs", () => {
    expect(formatOrderItems([{ name: "Ghoul Prime", quantity: 2 }, { name: "Cola", quantity: 1 }])).toBe(
      "2x Ghoul Prime, 1x Cola"
    );
  });

  it("is an empty string for no items", () => {
    expect(formatOrderItems([])).toBe("");
  });
});

describe("normalizeCoupon", () => {
  it("uppercases the code and defaults the optional fields", () => {
    expect(normalizeCoupon({ code: "ghoul20" })).toEqual({
      code: "GHOUL20",
      type: "percentage",
      value: 0,
      minOrder: 0,
      isActive: true,
      description: ""
    });
  });

  it("coerces numeric strings and preserves an explicit inactive flag", () => {
    const coupon = normalizeCoupon({
      code: "blood50",
      type: "fixed",
      value: "50" as unknown as number,
      minOrder: "200" as unknown as number,
      isActive: false,
      description: "خصم"
    });
    expect(coupon).toMatchObject({ type: "fixed", value: 50, minOrder: 200, isActive: false });
  });

  it("falls back to 0 for unparseable values", () => {
    expect(normalizeCoupon({ code: "X", value: "abc" as unknown as number }).value).toBe(0);
  });
});

describe("validateCoupon", () => {
  const coupons: Coupon[] = [
    { code: "GHOUL20", type: "percentage", value: 20, minOrder: 150, isActive: true, description: "" },
    { code: "DEAD", type: "fixed", value: 10, minOrder: 0, isActive: false, description: "" }
  ];

  it("matches case-insensitively", () => {
    const result = validateCoupon(coupons, "ghoul20", 200);
    expect(result.status).toBe("success");
  });

  it("rejects unknown codes", () => {
    expect(validateCoupon(coupons, "NOPE", 500).status).toBe("not-found");
  });

  it("rejects inactive coupons", () => {
    expect(validateCoupon(coupons, "DEAD", 500).status).toBe("not-found");
  });

  it("rejects a subtotal below the minimum order", () => {
    const result = validateCoupon(coupons, "GHOUL20", 149);
    expect(result.status).toBe("below-minimum");
  });

  it("accepts a subtotal exactly at the minimum order", () => {
    expect(validateCoupon(coupons, "GHOUL20", 150).status).toBe("success");
  });
});
