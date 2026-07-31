import { Order } from "../types";

const HISTORY_KEY = "ghoul_order_history";
const MAX_HISTORY = 25;

export function loadLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrders(orders: Order[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(orders.slice(0, MAX_HISTORY)));
  } catch {
    // Storage may be unavailable (private mode / quota); history is best-effort.
  }
}

export function addLocalOrder(order: Order): Order[] {
  const orders = [order, ...loadLocalOrders().filter((o) => o.orderId !== order.orderId)];
  saveLocalOrders(orders);
  return orders.slice(0, MAX_HISTORY);
}
