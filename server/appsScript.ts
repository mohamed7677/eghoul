interface ForwardableOrder {
  orderId: string;
  name: string;
  phone: string;
  items: { quantity: number; name: string }[];
  extras: string[];
  totalPrice: number;
  timestamp: string;
  status: string;
}

// Mirrors an order into the configured Google Apps Script sheet endpoint.
export function forwardOrderToAppsScript(
  appsScriptUrl: string,
  order: ForwardableOrder,
  action?: string
): void {
  if (!appsScriptUrl) return;

  const payload = {
    orderId: order.orderId,
    name: order.name,
    phone: order.phone,
    items: (order.items || []).map((item) => `${item.quantity}x ${item.name}`).join(", "),
    extras: (order.extras || []).join(", "),
    totalPrice: order.totalPrice,
    timestamp: order.timestamp,
    status: order.status,
    ...(action ? { action } : {})
  };

  fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(payload)
  })
    .then((response) => console.log(`Forwarded order ${order.orderId}. Status: ${response.status}`))
    .catch((err) => console.error("Failed to forward order to Google Sheets:", err.message));
}
