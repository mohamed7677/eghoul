import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

import { dataFile, readJSONFile, seedJSONFile, writeJSONFile } from "./server/jsonStore";
import { registerCollectionRoutes } from "./server/collectionRoutes";
import { forwardOrderToAppsScript } from "./server/appsScript";
import { MENU_ITEMS, DEFAULT_CATEGORIES, EXTRA_OPTIONS } from "./src/data";
import { Coupon, MediaItem, MenuItem, Order } from "./src/types";

const app = express();
const PORT = 3000;

// File paths
const ORDERS_FILE = dataFile("orders.json");
const SETTINGS_FILE = dataFile("settings.json");
const MENU_FILE = dataFile("menu.json");
const CATEGORIES_FILE = dataFile("categories.json");
const EXTRAS_FILE = dataFile("extras.json");
const DISCOUNTS_FILE = dataFile("discounts.json");
const MEDIA_FILE = dataFile("media.json");
const COUPONS_FILE = dataFile("coupons.json");

// Express middlewares
app.use(express.json({ limit: "25mb" })); // Increase limit for media library base64 uploads

// =================================================================
// DATA STORAGE INITIALIZATION WITH DEFAULT AL-GHOUL THEMATIC DATA
// =================================================================

const INITIAL_MEDIA: MediaItem[] = [
  { id: "m1", name: "برجر الغول الأصلي", url: "/src/assets/images/beef_ghoul_prime_1782719474235.jpg" },
  { id: "m2", name: "دخان المقابر", url: "/src/assets/images/beef_cemetery_1782719498845.jpg" },
  { id: "m3", name: "قرمشة الفانتوم", url: "/src/assets/images/chicken_phantom_1782719488356.jpg" },
  { id: "m4", name: "صائد الفامباير", url: "/src/assets/images/beef_vampire_slayer_1782719516534.jpg" },
  { id: "m5", name: "دجاج المصحة الحار", url: "/src/assets/images/chicken_asylum_hot_1782719529007.jpg" },
  { id: "m6", name: "خاطف الأرواح", url: "/src/assets/images/chicken_soul_snatcher_1782719542788.jpg" }
];

const INITIAL_COUPONS: Coupon[] = [
  { code: "GHOUL20", type: "percentage", value: 20, minOrder: 150, isActive: true, description: "خصم الغول المئوي الممتاز ٢٠٪ للطلبات فوق ١٥٠ ج.م" },
  { code: "BLOOD50", type: "fixed", value: 50, minOrder: 200, isActive: true, description: "خصم دماء الغول بقيمة ٥٠ ج.م للطلبات فوق ٢٠٠ ج.م" },
  { code: "FANTOM15", type: "percentage", value: 15, minOrder: 100, isActive: true, description: "خصم شبح الفانتوم بقيمة ١٥٪ للطلبات فوق ١٠٠ ج.م" }
];

// Initialize local JSON collections on startup if they do not exist
seedJSONFile(MENU_FILE, MENU_ITEMS);
seedJSONFile(CATEGORIES_FILE, DEFAULT_CATEGORIES);
seedJSONFile(EXTRAS_FILE, EXTRA_OPTIONS);
seedJSONFile(DISCOUNTS_FILE, []);
seedJSONFile(MEDIA_FILE, INITIAL_MEDIA);
seedJSONFile(COUPONS_FILE, INITIAL_COUPONS);

const byDisplayOrder = (a: { displayOrder?: number }, b: { displayOrder?: number }) =>
  (a.displayOrder || 0) - (b.displayOrder || 0);

// Helper to check and expire discounts automatically
function checkAndExpireDiscounts(items: MenuItem[]): MenuItem[] {
  const now = new Date();
  let modified = false;

  const updatedItems = items.map(item => {
    const discount = item.discount;
    if (!discount || !discount.isActive) return item;

    const notStarted = discount.startDate ? now < new Date(discount.startDate) : false;
    const expired = discount.endDate ? now > new Date(discount.endDate) : false;
    if (!notStarted && !expired) return item;

    modified = true;
    return { ...item, discount: { ...discount, isActive: false } };
  });

  if (modified) {
    writeJSONFile(MENU_FILE, updatedItems);
  }
  return updatedItems;
}

const readSettings = () => readJSONFile(SETTINGS_FILE, { googleAppsScriptUrl: "" });

// =================================================================
// API ROUTES
// =================================================================

// 1. Get Settings
app.get("/api/settings", (req, res) => {
  res.json(readSettings());
});

// 2. Save Settings
app.post("/api/settings", (req, res) => {
  const { googleAppsScriptUrl } = req.body;
  const settings = { googleAppsScriptUrl: googleAppsScriptUrl || "" };
  writeJSONFile(SETTINGS_FILE, settings);
  res.json({ status: "success", settings });
});

// 3. Get all orders
app.get("/api/orders", (req, res) => {
  const orders = readJSONFile<Order[]>(ORDERS_FILE, []);
  const sortedOrders = [...orders].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  res.json(sortedOrders);
});

// 4. Get order by ID
app.get("/api/orders/:id", (req, res) => {
  const orders = readJSONFile<Order[]>(ORDERS_FILE, []);
  const order = orders.find((o) => o.orderId === req.params.id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  res.json(order);
});

// 5. Update order status
app.post("/api/orders/update-status", (req, res) => {
  const { orderId, status } = req.body;
  if (!orderId || !status) {
    return res.status(400).json({ error: "orderId and status are required" });
  }

  const orders = readJSONFile<Order[]>(ORDERS_FILE, []);
  const index = orders.findIndex((o) => o.orderId === orderId);
  if (index === -1) {
    return res.status(404).json({ error: "Order not found" });
  }

  orders[index].status = status;
  writeJSONFile(ORDERS_FILE, orders);

  forwardOrderToAppsScript(readSettings().googleAppsScriptUrl, orders[index], "updateStatus");

  res.json({ status: "success", order: orders[index] });
});

// 6. Submit a new order
app.post("/api/orders", async (req, res) => {
  const { name, phone, address, items, extras, totalPrice } = req.body;

  if (!name || !phone || !items || items.length === 0) {
    return res.status(400).json({ error: "Name, phone, and items are required" });
  }

  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const randomChars = "XYZKMR".charAt(Math.floor(Math.random() * 6));
  const orderId = `GHL-${randomDigits}-${randomChars}`;

  const newOrder: Order = {
    orderId,
    name,
    phone,
    address: address || "Dine In / Pick Up",
    items,
    extras: extras || [],
    totalPrice: parseFloat(totalPrice) || 0,
    timestamp: new Date().toISOString(),
    status: "New"
  };

  const orders = readJSONFile<Order[]>(ORDERS_FILE, []);
  orders.push(newOrder);
  writeJSONFile(ORDERS_FILE, orders);

  forwardOrderToAppsScript(readSettings().googleAppsScriptUrl, newOrder);

  res.status(201).json(newOrder);
});


// ── DYNAMIC MENU API (CRUD & DUPLICATION) ──

registerCollectionRoutes<MenuItem>(app, "/api/menu", {
  file: MENU_FILE,
  seed: MENU_ITEMS,
  idKey: "id",
  responseKey: "item",
  sort: byDisplayOrder,
  transformOnRead: checkAndExpireDiscounts
});

app.post("/api/menu/duplicate", (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: "Id is required" });
  }

  const menu = readJSONFile<MenuItem[]>(MENU_FILE, MENU_ITEMS);
  const original = menu.find((m) => m.id === id);
  if (!original) {
    return res.status(404).json({ error: "Original item not found" });
  }

  const duplicate = {
    ...original,
    id: `${original.id}-copy-${Date.now()}`,
    name: `${original.name} (نسخة)`,
    nameAr: `${original.nameAr || original.name} (نسخة)`,
    nameEn: `${original.nameEn || original.name} (Copy)`,
    displayOrder: (original.displayOrder || 0) + 1
  };

  menu.push(duplicate);
  writeJSONFile(MENU_FILE, menu);
  res.json({ status: "success", item: duplicate });
});


// ── DYNAMIC CATEGORIES API ──

registerCollectionRoutes(app, "/api/categories", {
  file: CATEGORIES_FILE,
  seed: DEFAULT_CATEGORIES,
  idKey: "id",
  responseKey: "category",
  sort: byDisplayOrder
});


// ── DYNAMIC EXTRAS / ADD-ONS API ──

registerCollectionRoutes(app, "/api/extras", {
  file: EXTRAS_FILE,
  seed: EXTRA_OPTIONS,
  idKey: "id",
  responseKey: "extra"
});


// ── MEDIA LIBRARY API ──

registerCollectionRoutes(app, "/api/media", {
  file: MEDIA_FILE,
  seed: INITIAL_MEDIA,
  idKey: "id",
  responseKey: "item",
  enableUpsert: false // media records are created through the upload route below
});

app.post("/api/media/upload", (req, res) => {
  const { name, url, size, type } = req.body;
  if (!url || !name) {
    return res.status(400).json({ error: "url and name are required" });
  }

  const media = readJSONFile<MediaItem[]>(MEDIA_FILE, INITIAL_MEDIA);
  const newItem: MediaItem = {
    id: `media-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    url,
    size: size || "N/A",
    type: type || "image/jpeg"
  };

  media.unshift(newItem); // put at start
  writeJSONFile(MEDIA_FILE, media);
  res.json({ status: "success", item: newItem });
});


// ── DYNAMIC COUPONS API ──

registerCollectionRoutes<Coupon>(app, "/api/coupons", {
  file: COUPONS_FILE,
  seed: INITIAL_COUPONS,
  idKey: "code",
  responseKey: "coupon",
  caseInsensitiveId: true,
  normalize: (body) => ({
    code: String(body?.code || "").toUpperCase(),
    type: body?.type || "percentage",
    value: parseFloat(body?.value) || 0,
    minOrder: parseFloat(body?.minOrder) || 0,
    isActive: body?.isActive !== false,
    description: body?.description || ""
  })
});

app.post("/api/coupons/validate", (req, res) => {
  const { code, subtotal } = req.body;
  if (!code) {
    return res.status(400).json({ error: "Code is required" });
  }

  const coupons = readJSONFile<Coupon[]>(COUPONS_FILE, INITIAL_COUPONS);
  const coupon = coupons.find((c) => c.code.toUpperCase() === code.toUpperCase() && c.isActive);

  if (!coupon) {
    return res.status(404).json({ error: "كود الخصم غير موجود أو انتهت صلاحيته 💀" });
  }

  if (subtotal < coupon.minOrder) {
    return res.status(400).json({ 
      error: `الحد الأدنى لاستخدام هذا الميثاق هو ${coupon.minOrder} ج.م. قيمة وليمتك الحالية ${subtotal} ج.م.` 
    });
  }

  res.json({ status: "success", coupon });
});


// Vite Middleware Integration & Production Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AL-GHOUL Burger Kitchen server running on http://localhost:${PORT}`);
  });
}

startServer();
