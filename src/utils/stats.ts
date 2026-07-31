import { Category, MenuItem, Order } from "../types";

export interface DashboardStats {
  totalRevenue: number;
  totalOrdersCount: number;
  activeDiscountsCount: number;
  availableProductsCount: number;
  outOfStockCount: number;
  categoriesCount: number;
  todayOrdersCount: number;
  lowStockCount: number;
}

export function computeDashboardStats(
  orders: Order[],
  menu: MenuItem[],
  categories: Category[],
  now: Date = new Date()
): DashboardStats {
  const totalRevenue = orders.reduce(
    (sum, order) => (order.status === "Delivered" ? sum + order.totalPrice : sum),
    0
  );

  const todayStr = now.toISOString().split("T")[0];
  const todayOrdersCount = orders.filter((order) => order.timestamp.startsWith(todayStr)).length;

  const liveItems = menu.filter((item) => !item.isArchived);

  return {
    totalRevenue: Math.round(totalRevenue),
    totalOrdersCount: orders.length,
    activeDiscountsCount: menu.filter((item) => item.discount && item.discount.isActive).length,
    availableProductsCount: liveItems.filter((item) => item.availability === "in-stock").length,
    outOfStockCount: liveItems.filter((item) => item.availability === "out-of-stock").length,
    categoriesCount: categories.length,
    todayOrdersCount,
    lowStockCount: liveItems.filter((item) => item.availability === "low-stock").length
  };
}
