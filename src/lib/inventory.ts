import { storeApi, type Order } from "@/lib/api";
import type { ProProduct } from "@/lib/merchant-pro";

/** Stock fields the server keeps on a product. Missing stockQty = stock is not tracked for it. */
export type StockProduct = ProProduct & { stockQty?: number | null; lowStockAt?: number | null; barcode?: string | null; sku?: string | null };
export type StockState = "untracked" | "out" | "low" | "ok";
export const DEFAULT_LOW_STOCK = 5;

export const isTracked = (p: StockProduct) => typeof p.stockQty === "number" && Number.isFinite(p.stockQty);

export function stockState(p: StockProduct): StockState {
  if (!isTracked(p)) return "untracked";
  const qty = p.stockQty as number;
  if (qty <= 0) return "out";
  return qty <= (p.lowStockAt ?? DEFAULT_LOW_STOCK) ? "low" : "ok";
}

export const normalizeCode = (code: string) => code.trim().replace(/\s+/g, "");

/** Exact barcode / SKU match first; otherwise null (a scan never guesses a product). */
export function findByCode<T extends StockProduct>(products: T[], code: string): T | null {
  const c = normalizeCode(code);
  if (!c) return null;
  return products.find((p) => (p.barcode && normalizeCode(p.barcode) === c) || (p.sku && normalizeCode(p.sku) === c)) ?? null;
}

/** Search box: barcode/SKU exact, else name contains the text. */
export function searchStock<T extends StockProduct>(products: T[], text: string): T[] {
  const q = text.trim().toLowerCase();
  if (!q) return products;
  const exact = findByCode(products, q);
  if (exact) return [exact];
  return products.filter((p) => p.name.toLowerCase().includes(q));
}

export type SoldLine = { name: string; qty: number; revenue: number };
const DAY = 86_400_000;

/** Units sold per product (delivered orders only) in the last `days` days. */
export function salesByProduct(orders: Pick<Order, "status" | "createdAt" | "items">[], days: number, now = Date.now()): SoldLine[] {
  const from = now - days * DAY;
  const map = new Map<string, SoldLine>();
  for (const o of orders) {
    if (o.status !== "delivered") continue;
    const t = Date.parse(o.createdAt);
    if (!(t >= from && t <= now)) continue;
    for (const it of o.items ?? []) {
      const line = map.get(it.name) ?? { name: it.name, qty: 0, revenue: 0 };
      line.qty += it.quantity;
      line.revenue += it.quantity * it.price;
      map.set(it.name, line);
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty);
}

/** Days until a product runs out at its recent selling pace (null when it isn't selling). */
export function daysLeft(stockQty: number, soldInPeriod: number, periodDays: number): number | null {
  if (soldInPeriod <= 0 || periodDays <= 0) return null;
  return Math.max(0, Math.floor(stockQty / (soldInPeriod / periodDays)));
}

export type StockUpdate = { stockQty?: number; lowStockAt?: number; barcode?: string };

export function validateStockUpdate(u: StockUpdate) {
  if (u.stockQty !== undefined && !(Number.isInteger(u.stockQty) && u.stockQty >= 0 && u.stockQty <= 100000)) throw new Error("الكمية لازم تكون رقم صحيح من ٠ لـ ١٠٠٠٠٠.");
  if (u.lowStockAt !== undefined && !(Number.isInteger(u.lowStockAt) && u.lowStockAt >= 0 && u.lowStockAt <= 10000)) throw new Error("حد التنبيه لازم يكون رقم صحيح من ٠ لـ ١٠٠٠٠.");
  if (u.barcode !== undefined && !/^[A-Za-z0-9._-]{0,64}$/.test(normalizeCode(u.barcode))) throw new Error("الكود لازم يكون حروف إنجليزي أو أرقام بس (لحد ٦٤).");
  return { ...u, ...(u.barcode !== undefined ? { barcode: normalizeCode(u.barcode) } : {}) };
}

/**
 * Saves stock fields, then reads the product back: success is reported only when the server
 * actually kept the values (an older server silently drops unknown fields).
 */
export async function saveStock(id: string, update: StockUpdate): Promise<StockProduct> {
  const body = validateStockUpdate(update);
  await storeApi(`/store/products/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) });
  const list = await storeApi<StockProduct[] | { items?: StockProduct[] }>("/store/products");
  const items = Array.isArray(list) ? list : list?.items ?? [];
  const saved = items.find((p) => p._id === id);
  const kept = saved && (body.stockQty === undefined || saved.stockQty === body.stockQty) && (body.barcode === undefined || (saved.barcode ?? "") === body.barcode) && (body.lowStockAt === undefined || saved.lowStockAt === body.lowStockAt);
  if (!kept) throw new Error("السيرفر لسه ما بيحفظش المخزون. الميزة هتشتغل أول ما فريق السيرفر يفعّلها.");
  return saved;
}
