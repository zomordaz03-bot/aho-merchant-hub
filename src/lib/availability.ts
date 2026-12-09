import { storeApi, type StoreProfile, type Product } from "./api";

export type AvailabilityFilter = "all" | "available" | "unavailable";
export function storeAccepting(profile: StoreProfile | null, now = Date.now()) {
  return profile?.isOpen === true && !(profile.pausedUntil && Date.parse(profile.pausedUntil) > now);
}
export function filterAvailability<T extends Product>(products: T[], query: string, filter: AvailabilityFilter) {
  const term = query.trim().toLocaleLowerCase();
  return products.filter((p) => (!term || p.name.toLocaleLowerCase().includes(term)) &&
    (filter === "all" || (p.isAvailable !== false) === (filter === "available")));
}
export async function changeStoreAvailability(isOpen: boolean) {
  await storeApi("/store/profile", { method: "PATCH", body: JSON.stringify({ isOpen, pausedUntil: null }) });
  const profile = await storeApi<StoreProfile>("/store/profile");
  if (profile.isOpen !== isOpen || (profile.pausedUntil && Date.parse(profile.pausedUntil) > Date.now())) {
    throw new Error("تعذر تأكيد حالة المحل. حدّث الصفحة قبل المحاولة تاني.");
  }
}
export async function changeProductAvailability(id: string, isAvailable: boolean) {
  await storeApi(`/store/products/${encodeURIComponent(id)}`, {
    method: "PATCH", body: JSON.stringify({ isAvailable, availableAt: null }),
  });
  const products = await storeApi<Product[]>("/store/products");
  if (products.find((p) => p._id === id)?.isAvailable !== isAvailable) {
    throw new Error("تعذر تأكيد توفر المنتج. حدّث الصفحة قبل المحاولة تاني.");
  }
}