/** Local-only preview data for the "browse without account" button; never sent to the server. */
export const DEMO_TOKEN = "demo-preview";
export const demoSession = () => JSON.stringify({
  user: { id: "demo", name: "مطعم تجريبي", role: "store", phone: "+201000000000" },
  tokens: { accessToken: DEMO_TOKEN, refreshToken: DEMO_TOKEN }, demo: true, at: Date.now(),
});
const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const orders = [
  { _id: "d1", orderNumber: "1042", status: "pending", total: 18500, createdAt: ago(3), paymentMethod: "cash", items: [{ name: "وجبة فراخ مشوية", quantity: 2, price: 7500 }, { name: "بيبسي", quantity: 2, price: 1750 }], customerId: { phone: "01012345678" } },
  { _id: "d2", orderNumber: "1041", status: "on_the_way", riderId: { name: "أحمد المندوب", phone: "01122334455", vehicle: "موتوسيكل" }, acceptedAt: ago(24), readyAt: ago(15), pickedUpAt: ago(10), etaMinutes: 12, address: { label: "البيت", line1: "شارع الجمهورية 12", zoneNameAr: "المنصورة" }, total: 9500, createdAt: ago(25), paymentMethod: "card", items: [{ name: "ساندوتش شاورما", quantity: 3, price: 3166 }] },
  { _id: "d3", orderNumber: "1039", status: "delivered", total: 24000, createdAt: ago(180), paymentMethod: "cash", items: [{ name: "بيتزا مشكل", quantity: 2, price: 12000 }] },
];
let products = [
  { _id: "p1", name: "وجبة فراخ مشوية", description: "نص فرخة مع أرز وسلطة", price: 7500, category: "وجبات", isAvailable: true },
  { _id: "p2", name: "ساندوتش شاورما", description: "شاورما فراخ بالطحينة", price: 3200, category: "ساندوتشات", isAvailable: true },
  { _id: "p3", name: "بيتزا مشكل", price: 12000, category: "بيتزا", isAvailable: false },
];
let profile: Record<string, unknown> = { name: "مطعم تجريبي", description: "أكل بيتي", address: "شارع الجمهورية، المنصورة", phone: "+201000000000", isOpen: true, deliveryFee: 500, minOrder: 0, etaMinutes: 35, categories: ["وجبات", "ساندوتشات"] };
export function demoApi(path: string, init: RequestInit = {}): unknown {
  const method = (init.method || "GET").toUpperCase();
  const body = init.body ? JSON.parse(String(init.body)) : {};
  if (path === "/store/uploads") return { url: body.data };
  if (path.startsWith("/store/profile") && method === "PATCH") { profile = { ...profile, ...body }; return profile; }
  const m = path.match(/^\/store\/orders\/([^/]+)\/(\w+)/);
  if (m?.[2] === "tracking") return { location: { lat: 31.0409 + Math.random() * 0.002, lng: 31.3785 + Math.random() * 0.002 }, etaMinutes: 12 };
  if (m?.[2] === "ready") { const o = orders.find((x) => x._id === m[1]); if (o) o.status = "ready"; return { status: "ready" }; }
  if (m?.[2] === "handover") { const o = orders.find((x) => x._id === m[1]) as Record<string, unknown> | undefined; if (o) { o["status"] = "picked_up"; o["proofs"] = [{ type: "handover", url: body.photoUrl, at: new Date().toISOString() }]; } return { status: "picked_up" }; }
  if (m) { const o = orders.find((x) => x._id === m[1]); if (o) o.status = m[2] === "accept" ? "accepted" : "rejected"; return { status: o?.status }; }
  if (path.startsWith("/store/orders")) return orders;
  const p = path.match(/^\/store\/products\/([^/]+)/);
  if (p && method === "DELETE") { products = products.filter((x) => x._id !== p[1]); return {}; }
  if (p) { products = products.map((x) => (x._id === p[1] ? { ...x, ...body } : x)); return products.find((x) => x._id === p[1]); }
  if (path === "/store/products" && method === "POST") { const n = { _id: `p${Date.now()}`, isAvailable: true, ...body }; products = [n, ...products]; return n; }
  if (path.startsWith("/store/products")) return products;
  if (path.startsWith("/store/profile")) return profile;
  return {};
}
