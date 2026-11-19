/** Local-only preview data for the "browse without account" button; never sent to the server. */
export const DEMO_TOKEN = "demo-preview";
export const demoSession = () => JSON.stringify({
  user: { id: "demo", name: "مطعم تجريبي", role: "store", phone: "+201000000000" },
  tokens: { accessToken: DEMO_TOKEN, refreshToken: DEMO_TOKEN }, demo: true, at: Date.now(),
});
const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const orders = [
  { _id: "d1", orderNumber: "1042", status: "pending", total: 18500, createdAt: ago(3), paymentMethod: "cash", items: [{ name: "وجبة فراخ مشوية", quantity: 2, price: 7500 }, { name: "بيبسي", quantity: 2, price: 1750 }], customerId: { phone: "01012345678" } },
  { _id: "d2", orderNumber: "1041", status: "preparing", total: 9500, createdAt: ago(25), paymentMethod: "card", items: [{ name: "ساندوتش شاورما", quantity: 3, price: 3166 }] },
  { _id: "d3", orderNumber: "1039", status: "delivered", total: 24000, createdAt: ago(180), paymentMethod: "cash", items: [{ name: "بيتزا مشكل", quantity: 2, price: 12000 }] },
];
let products = [
  { _id: "p1", name: "وجبة فراخ مشوية", description: "نص فرخة مع أرز وسلطة", price: 7500, category: "وجبات", isAvailable: true },
  { _id: "p2", name: "ساندوتش شاورما", description: "شاورما فراخ بالطحينة", price: 3200, category: "ساندوتشات", isAvailable: true },
  { _id: "p3", name: "بيتزا مشكل", price: 12000, category: "بيتزا", isAvailable: false },
];
export function demoApi(path: string, init: RequestInit = {}): unknown {
  const method = (init.method || "GET").toUpperCase();
  const body = init.body ? JSON.parse(String(init.body)) : {};
  const m = path.match(/^\/store\/orders\/([^/]+)\/(\w+)/);
  if (m) { const o = orders.find((x) => x._id === m[1]); if (o) o.status = m[2] === "accept" ? "accepted" : "rejected"; return { status: o?.status }; }
  if (path.startsWith("/store/orders")) return orders;
  const p = path.match(/^\/store\/products\/([^/]+)/);
  if (p && method === "DELETE") { products = products.filter((x) => x._id !== p[1]); return {}; }
  if (p) { products = products.map((x) => (x._id === p[1] ? { ...x, ...body } : x)); return products.find((x) => x._id === p[1]); }
  if (path === "/store/products" && method === "POST") { const n = { _id: `p${Date.now()}`, isAvailable: true, ...body }; products = [n, ...products]; return n; }
  if (path.startsWith("/store/products")) return products;
  if (path.startsWith("/store/profile")) return { name: "مطعم تجريبي", phone: "+201000000000", isOpen: true };
  return {};
}
