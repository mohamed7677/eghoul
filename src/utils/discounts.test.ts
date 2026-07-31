import { describe, expect, it } from "vitest";
import { activeDiscountCount, applyDiscountExpiry, isDiscountLive, sortByDisplayOrder } from "./discounts";
import { DiscountConfig, MenuItem } from "../types";

const NOW = new Date("2026-07-31T00:00:00.000Z");

function makeDiscount(overrides: Partial<DiscountConfig> = {}): DiscountConfig {
  return { id: "d", type: "percentage", value: 10, isActive: true, badgeType: "Hot Deal", ...overrides };
}

describe("isDiscountLive", () => {
  it("is false without a discount", () => {
    expect(isDiscountLive(undefined, NOW)).toBe(false);
  });

  it("is false when flagged inactive", () => {
    expect(isDiscountLive(makeDiscount({ isActive: false }), NOW)).toBe(false);
  });

  it("is true for an open-ended active discount", () => {
    expect(isDiscountLive(makeDiscount(), NOW)).toBe(true);
  });

  it("is false past the end date", () => {
    expect(isDiscountLive(makeDiscount({ endDate: "2026-07-30T00:00:00.000Z" }), NOW)).toBe(false);
  });

  it("is false before the start date", () => {
    expect(isDiscountLive(makeDiscount({ startDate: "2026-08-01T00:00:00.000Z" }), NOW)).toBe(false);
  });

  it("is true inside the date window", () => {
    const discount = makeDiscount({
      startDate: "2026-07-01T00:00:00.000Z",
      endDate: "2026-08-31T00:00:00.000Z"
    });
    expect(isDiscountLive(discount, NOW)).toBe(true);
  });
});

describe("applyDiscountExpiry", () => {
  it("reports no change when every discount is still live", () => {
    const items = [{ id: "a", discount: makeDiscount() }, { id: "b" }];
    const result = applyDiscountExpiry(items, NOW);
    expect(result.modified).toBe(false);
    expect(result.items[0].discount!.isActive).toBe(true);
  });

  it("deactivates an expired discount without mutating the input", () => {
    const items = [{ id: "a", discount: makeDiscount({ endDate: "2026-07-01T00:00:00.000Z" }) }];
    const result = applyDiscountExpiry(items, NOW);
    expect(result.modified).toBe(true);
    expect(result.items[0].discount!.isActive).toBe(false);
    expect(items[0].discount!.isActive).toBe(true);
  });

  it("deactivates a discount that has not started yet", () => {
    const items = [{ id: "a", discount: makeDiscount({ startDate: "2026-09-01T00:00:00.000Z" }) }];
    expect(applyDiscountExpiry(items, NOW).items[0].discount!.isActive).toBe(false);
  });

  it("leaves already inactive discounts untouched", () => {
    const items = [{ id: "a", discount: makeDiscount({ isActive: false, endDate: "2020-01-01" }) }];
    const result = applyDiscountExpiry(items, NOW);
    expect(result.modified).toBe(false);
  });
});

describe("sortByDisplayOrder", () => {
  it("sorts ascending and treats a missing order as 0", () => {
    const items = [{ id: "c", displayOrder: 3 }, { id: "a" }, { id: "b", displayOrder: 1 }];
    expect(sortByDisplayOrder(items).map((i) => i.id)).toEqual(["a", "b", "c"]);
  });

  it("does not mutate the input array", () => {
    const items = [{ id: "b", displayOrder: 2 }, { id: "a", displayOrder: 1 }];
    sortByDisplayOrder(items);
    expect(items[0].id).toBe("b");
  });
});

describe("activeDiscountCount", () => {
  it("counts only items with an active discount", () => {
    const menu = [
      { discount: makeDiscount() },
      { discount: makeDiscount({ isActive: false }) },
      {}
    ] as MenuItem[];
    expect(activeDiscountCount(menu)).toBe(1);
  });
});
