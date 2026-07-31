import { describe, expect, it } from "vitest";
import {
  DELIVERY_FEE,
  buildCartItemId,
  calculateDineInFee,
  calculateDiscountAmount,
  calculateItemPrice,
  calculateSubtotal,
  calculateTotalPrice,
  changeCartItemQuantity
} from "./pricing";
import { CartItem, Coupon, MenuItem, ProductVariant } from "../types";

function makeItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: "beef-test",
    name: "Test Burger",
    nameAr: "Test Burger",
    nameEn: "Test Burger",
    description: "",
    descriptionAr: "",
    descriptionEn: "",
    price: 200,
    type: "beef",
    category: "beef",
    image: "",
    availability: "in-stock",
    prepTime: 10,
    calories: 700,
    ingredients: [],
    allergens: [],
    displayOrder: 1,
    ...overrides
  };
}

function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: "line-1",
    menuItemId: "beef-test",
    name: "Test Burger",
    price: 100,
    quantity: 1,
    type: "beef",
    bunType: "obsidian",
    ...overrides
  };
}

const variant: ProductVariant = {
  id: "v2",
  name: "Double",
  price: 260,
  calories: 1180,
  availability: "in-stock"
};

describe("calculateItemPrice", () => {
  it("returns the base price when there is no discount", () => {
    expect(calculateItemPrice(makeItem(), null)).toBe(200);
  });

  it("prefers the selected variant price over the base price", () => {
    expect(calculateItemPrice(makeItem(), variant)).toBe(260);
  });

  it("applies a percentage discount to the variant price", () => {
    const item = makeItem({
      discount: { id: "d", type: "percentage", value: 10, isActive: true, badgeType: "Hot Deal" }
    });
    expect(calculateItemPrice(item, variant)).toBe(234);
  });

  it("applies a fixed discount", () => {
    const item = makeItem({
      discount: { id: "d", type: "fixed", value: 15, isActive: true, badgeType: "Sale" }
    });
    expect(calculateItemPrice(item, null)).toBe(185);
  });

  it("never returns a negative price for an oversized fixed discount", () => {
    const item = makeItem({
      discount: { id: "d", type: "fixed", value: 500, isActive: true, badgeType: "Sale" }
    });
    expect(calculateItemPrice(item, null)).toBe(0);
  });

  it("ignores inactive discounts", () => {
    const item = makeItem({
      discount: { id: "d", type: "percentage", value: 50, isActive: false, badgeType: "Sale" }
    });
    expect(calculateItemPrice(item, null)).toBe(200);
  });
});

describe("calculateSubtotal", () => {
  it("is zero for an empty cart", () => {
    expect(calculateSubtotal([])).toBe(0);
  });

  it("multiplies each line by its quantity", () => {
    const cart = [
      makeCartItem({ id: "a", price: 100, quantity: 2 }),
      makeCartItem({ id: "b", price: 55.5, quantity: 1 })
    ];
    expect(calculateSubtotal(cart)).toBe(255.5);
  });
});

describe("calculateDineInFee", () => {
  it("charges the delivery fee for delivery orders", () => {
    expect(calculateDineInFee("delivery")).toBe(DELIVERY_FEE);
  });

  it("is free for dine-in orders", () => {
    expect(calculateDineInFee("dine-in")).toBe(0);
  });
});

describe("calculateDiscountAmount", () => {
  const percentage: Coupon = {
    code: "GHOUL20",
    type: "percentage",
    value: 20,
    minOrder: 150,
    isActive: true,
    description: ""
  };
  const fixed: Coupon = { ...percentage, code: "BLOOD50", type: "fixed", value: 50 };

  it("is zero without a coupon", () => {
    expect(calculateDiscountAmount(null, 300)).toBe(0);
  });

  it("takes a percentage of the subtotal", () => {
    expect(calculateDiscountAmount(percentage, 300)).toBe(60);
  });

  it("caps a fixed coupon at the subtotal", () => {
    expect(calculateDiscountAmount(fixed, 30)).toBe(30);
    expect(calculateDiscountAmount(fixed, 300)).toBe(50);
  });
});

describe("calculateTotalPrice", () => {
  const coupon: Coupon = {
    code: "BLOOD50",
    type: "fixed",
    value: 50,
    minOrder: 0,
    isActive: true,
    description: ""
  };

  it("adds the delivery fee after subtracting the coupon", () => {
    const cart = [makeCartItem({ price: 100, quantity: 2 })];
    expect(calculateTotalPrice(cart, coupon, "delivery")).toBe(190);
  });

  it("never goes below zero", () => {
    const cart = [makeCartItem({ price: 10, quantity: 1 })];
    expect(calculateTotalPrice(cart, coupon, "dine-in")).toBe(0);
  });
});

describe("buildCartItemId", () => {
  it("keys a line by its full customization", () => {
    expect(buildCartItemId("beef-test", "v2", "bone", "medium", "no onions")).toBe(
      "beef-test-v2-bone-medium-no-onions"
    );
  });

  it("falls back to the standard variant and empty comments", () => {
    expect(buildCartItemId("beef-test", null, "obsidian", "well-done")).toBe(
      "beef-test-standard-obsidian-well-done-"
    );
  });
});

describe("changeCartItemQuantity", () => {
  it("returns the same cart when the line is missing", () => {
    const cart = [makeCartItem()];
    const result = changeCartItemQuantity(cart, "missing", 1);
    expect(result.cart).toBe(cart);
    expect(result.removed).toBe(false);
  });

  it("increments without mutating the original cart", () => {
    const cart = [makeCartItem({ quantity: 1 })];
    const result = changeCartItemQuantity(cart, "line-1", 1);
    expect(result.cart[0].quantity).toBe(2);
    expect(cart[0].quantity).toBe(1);
    expect(result.removed).toBe(false);
  });

  it("removes the line when the quantity hits zero", () => {
    const cart = [makeCartItem({ quantity: 1 })];
    const result = changeCartItemQuantity(cart, "line-1", -1);
    expect(result.cart).toHaveLength(0);
    expect(result.removed).toBe(true);
  });
});
