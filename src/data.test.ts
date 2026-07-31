import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES, EXTRA_OPTIONS, MENU_ITEMS } from "./data";
import { calculateItemPrice } from "./utils/pricing";

describe("DEFAULT_CATEGORIES", () => {
  it("has unique ids", () => {
    const ids = DEFAULT_CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("starts with the catch-all category", () => {
    expect(DEFAULT_CATEGORIES[0].id).toBe("all");
    expect(DEFAULT_CATEGORIES[0].displayOrder).toBe(0);
  });
});

describe("MENU_ITEMS", () => {
  it("has unique ids and display orders", () => {
    const ids = MENU_ITEMS.map((i) => i.id);
    const orders = MENU_ITEMS.map((i) => i.displayOrder);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it("references an existing category and has a positive price", () => {
    const categoryIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
    for (const item of MENU_ITEMS) {
      expect(categoryIds).toContain(item.category);
      expect(item.price).toBeGreaterThan(0);
      expect(item.image).not.toBe("");
    }
  });

  it("never advertises an original price below the selling price", () => {
    for (const item of MENU_ITEMS) {
      if (item.originalPrice !== undefined) {
        expect(item.originalPrice).toBeGreaterThan(item.price);
      }
    }
  });

  it("prices every variant above zero and orders them by size", () => {
    for (const item of MENU_ITEMS) {
      if (!item.variants) continue;
      const prices = item.variants.map((v) => v.price);
      expect(prices.every((p) => p > 0)).toBe(true);
      expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    }
  });

  it("keeps discounted prices below the base price and above zero", () => {
    for (const item of MENU_ITEMS) {
      if (!item.discount?.isActive) continue;
      const discounted = calculateItemPrice(item, null);
      expect(discounted).toBeGreaterThan(0);
      expect(discounted).toBeLessThan(item.price);
    }
  });
});

describe("EXTRA_OPTIONS", () => {
  it("has unique ids", () => {
    const ids = EXTRA_OPTIONS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("allows at least one of each enabled extra at a non-negative price", () => {
    for (const extra of EXTRA_OPTIONS) {
      expect(extra.price).toBeGreaterThanOrEqual(0);
      if (extra.isEnabled) expect(extra.maxQuantity).toBeGreaterThanOrEqual(1);
    }
  });
});
