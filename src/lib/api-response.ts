import { ApiError } from "./api-error";
import { parseStoreCategories } from "./category-records";
import { parseContractRecords } from "./contract-records";
export function failedEnvelope(value: unknown): boolean {
  return typeof value === "object" && value !== null && (Reflect.get(value, "ok") === false || Reflect.get(value, "success") === false);
}
export async function parseApiJson<T>(response: Response): Promise<T> {
  const value: unknown = await response.json().catch(() => { throw new ApiError("server", response.status, "رد الخدمة غير صالح. حاول تاني."); });
  if (typeof value !== "object" || value === null || (!Array.isArray(value) && Object.keys(value).length === 0)) throw new ApiError("server", response.status, "رد الخدمة غير صالح. حاول تاني.");
  return value as T;
}
export function validateStoreRead(path: string, value: unknown) {
  const endpoint = path.split("?")[0];
  if (endpoint === "/store/categories") parseStoreCategories(value);
  if (endpoint === "/store/contracts") parseContractRecords(value);
  const collections = new Set(["/store/orders", "/store/products", "/store/reviews", "/store/coupons", "/store/combos", "/store/complaints", "/store/announcements"]);
  if ((collections.has(path) || path.endsWith("/messages")) && !Array.isArray(value)) throw new ApiError("server", 200, "رد الخدمة غير صالح. حاول تاني.");
  if (path === "/store/wallet") {
    const row = typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
    if (typeof row["balance"] !== "number" || !Number.isFinite(row["balance"]) || typeof row["pending"] !== "number" || !Number.isFinite(row["pending"]) || !Array.isArray(row["payouts"])) throw new ApiError("server", 200, "رد الخدمة غير صالح. حاول تاني.");
  }
}