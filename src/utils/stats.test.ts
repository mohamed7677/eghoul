import { describe, expect, it } from "vitest";
import { computeDashboardStats } from "./stats";
import { Category, MenuItem, Order } from "../types";

const NOW = new Date("2026-07-31T12:00:00.000Z");

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    orderId: "GHL-1234-X",
    name: "Ghoul",
    phone: "01000000000",
    address: "",
    items: [],
    extras: [],
    totalPrice: 100,
    timestamp: "2026-07-31T09:00:00.000Z",
    status: "New",
    ...overrides
  };
}

function makeMenuItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: "item",
    name: "",
    nameAr: "",
    nameEn: "",
    description: "",
    descriptionAr: "",
    descriptionEn: "",
    price: 100,
    type: "beef",
    category: "beef",
    image: "",
    availability: "in-stock",
    prepTime: 10,
    calories: 500,
    ingredients: [],
    allergens: [],
    displayOrder: 1,
    ...overrides
  };
}

const categories: Category[] = [
  { id: "beef", name: "", nameAr: "", nameEn: "", icon: "Beef", displayOrder: 1, isHidden: false }
];

describe("computeDashboardStats", () => {
  it("returns zeroed stats for empty data", () => {
    expect(computeDashboardStats([], [], [], NOW)).toEqual({
      totalRevenue: 0,
      totalOrdersCount: 0,
      activeDiscountsCount: 0,
      availableProductsCount: 0,
      outOfStockCount: 0,
      categoriesCount: 0,
      todayOrdersCount: 0,
      lowStockCount: 0
    });
  });

  it("counts revenue from delivered orders only and rounds it", () => {
    const orders = [
      makeOrder({ status: "Delivered", totalPrice: 100.4 }),
      makeOrder({ status: "Delivered", totalPrice: 50.2 }),
      makeOrder({ status: "New", totalPrice: 999 })
    ];
    const stats = computeDashboardStats(orders, [], categories, NOW);
    expect(stats.totalRevenue).toBe(151);
    expect(stats.totalOrdersCount).toBe(3);
  });

  it("counts only orders placed today", () => {
    const orders = [
      makeOrder({ timestamp: "2026-07-31T01:00:00.000Z" }),
      makeOrder({ timestamp: "2026-07-30T23:00:00.000Z" })
    ];
    expect(computeDashboardStats(orders, [], categories, NOW).todayOrdersCount).toBe(1);
  });

  it("excludes archived items from the stock counters", () => {
    const menu = [
      makeMenuItem({ id: "a", availability: "in-stock" }),
      makeMenuItem({ id: "b", availability: "out-of-stock" }),
      makeMenuItem({ id: "c", availability: "low-stock" }),
      makeMenuItem({ id: "d", availability: "in-stock", isArchived: true })
    ];
    const stats = computeDashboardStats([], menu, categories, NOW);
    expect(stats.availableProductsCount).toBe(1);
    expect(stats.outOfStockCount).toBe(1);
    expect(stats.lowStockCount).toBe(1);
    expect(stats.categoriesCount).toBe(1);
  });

  it("counts active discounts across the menu", () => {
    const menu = [
      makeMenuItem({
        id: "a",
        discount: { id: "d1", type: "percentage", value: 10, isActive: true, badgeType: "Hot Deal" }
      }),
      makeMenuItem({
        id: "b",
        discount: { id: "d2", type: "fixed", value: 10, isActive: false, badgeType: "Sale" }
      })
    ];
    expect(computeDashboardStats([], menu, categories, NOW).activeDiscountsCount).toBe(1);
  });
});
