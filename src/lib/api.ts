import { APP_CONFIG } from "@/config/app";
import { getItem, setItem, removeItem } from "./storage";
import { ApiError, responseError, timedFetch } from "./api-error";
import { prepareImage } from "./image-validation";
import { failedEnvelope, parseApiJson, validateStoreRead } from "./api-response";
import { formatMoney } from "./interface-language";

export class SessionExpired extends ApiError { constructor() { super("session", 401, "الجلسة انتهت. سجّل دخولك تاني."); } }

type Session = { user?: unknown; tokens?: { accessToken?: string; refreshToken?: string } };
async function readSession(): Promise<Session | null> {
  const s = await getItem("session");
  try { return s ? (JSON.parse(s) as Session) : null; } catch { return null; }
}

let inflight: Promise<Session | "invalid" | "offline" | "changed"> | null = null;
/** Renews the 1-hour access token with the 30-day refresh token. Only a server rejection ends the session. */
function refresh(s: Session) {
  inflight ??= (async () => {
    const rt = s.tokens?.refreshToken;
    if (!rt) return "invalid" as const;
    const res = await timedFetch(`${APP_CONFIG.apiBase}/auth/refresh`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: rt }),
    }).catch(() => null);
    if (!res) return "offline" as const;
    const current = await readSession();
    if (current?.tokens?.refreshToken !== rt) return "changed" as const;
    if (res.status === 401 || res.status === 403) return "invalid" as const;
    const j = await parseApiJson<{ tokens?: { accessToken?: string; refreshToken?: string }; data?: { tokens?: { accessToken?: string; refreshToken?: string }; accessToken?: string; refreshToken?: string }; accessToken?: string; refreshToken?: string }>(res).catch(() => null);
    if (!j || failedEnvelope(j)) return "offline" as const;
    const tokens = j?.data?.tokens ?? j?.tokens ?? j?.data ?? j;
    if (!res.ok || typeof tokens?.accessToken !== "string" || !tokens.accessToken) return "offline" as const;
    const next = { ...s, tokens: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken ?? rt } };
    if ((await readSession())?.tokens?.refreshToken !== rt) return "changed" as const;
    await setItem("session", JSON.stringify(next));
    return next;
  })().finally(() => { inflight = null; });
  return inflight;
}

const expiresSoon = (tok: string) => {
  try { const p = JSON.parse(atob((tok.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/"))); return p.exp * 1000 - Date.now() < 60_000; }
  catch { return false; }
};

/** Authenticated call to the shared Aho server using the app's own sign-in (no second login). */
export async function storeApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  let s = await readSession();
  if (!s?.tokens?.accessToken) throw new SessionExpired();
  const renew = async () => {
    if (!s) throw new SessionExpired();
    const r = await refresh(s);
    if (r === "changed") throw new SessionExpired(); // Never erase a newly signed-in account.
    if (r === "invalid") { await removeItem("session"); throw new SessionExpired(); }
    if (r === "offline") throw new Error("تعذر الاتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني.");
    s = r;
  };
  if (expiresSoon(s.tokens.accessToken)) await renew();
  if (!path.startsWith("/store/") && !path.startsWith("/auth/")) throw new Error("Invalid merchant API path");
  const call = (tok: string) => timedFetch(`${APP_CONFIG.apiBase}${path}`, {
    ...init, credentials: "omit",
    headers: { ...Object.fromEntries(new Headers(init.headers)), ...(init.body instanceof FormData ? {} : { "content-type": "application/json" }), authorization: `Bearer ${tok}` },
  });
  const token = () => { const value = s?.tokens?.accessToken; if (!value) throw new SessionExpired(); return value; };
  const ensureCurrent = async () => { if (s && (await readSession())?.tokens?.refreshToken !== s.tokens?.refreshToken) throw new SessionExpired(); };
  let res = await call(token());
  await ensureCurrent();
  if (res.status === 401) { await renew(); res = await call(token()); await ensureCurrent(); }
  if (res.status === 401) { await removeItem("session"); throw new SessionExpired(); }
  if (!res.ok) throw responseError(res.status);
  if (res.status === 204 && (init.method ?? "GET").toUpperCase() !== "GET") return undefined as T;
  const j = await parseApiJson<{ data?: T }>(res);
  if (failedEnvelope(j)) throw responseError(res.status);
  const data = (j?.data ?? j) as T;
  if ((init.method ?? "GET").toUpperCase() === "GET") validateStoreRead(path, data);
  await ensureCurrent();
  return data;
}

/** Reuses the shared session and refresh without creating a second sign-in. */
export async function merchantAccessToken(): Promise<string> {
  await storeApi("/store/profile");
  const s = await readSession();
  const token = s?.tokens?.accessToken;
  if (!token) throw new SessionExpired();
  return token;
}

export const egp = formatMoney;

export type Order = { _id: string; orderNumber: string; status: string; total: number; createdAt: string; paymentMethod?: string;
  items: { name: string; quantity: number; price: number }[]; customerId?: { phone?: string } };
export type Product = { _id: string; name: string; description?: string; price: number; category?: string; categoryId?: string | null; isAvailable?: boolean; image?: string; images?: string[]; addOns?: { name: string; price: number }[] };

export const STATUS_AR: Record<string, string> = {
  pending: "جديد", accepted: "مقبول", confirmed: "مؤكد", preparing: "بيتجهز", ready: "جاهز", picked_up: "مع المندوب",
  arriving_pickup: "جاهز", arriving_at_pickup: "جاهز", arrived_pickup: "جاهز", arrived_at_pickup: "جاهز",
  delivering: "في الطريق", arrived_customer: "في الطريق", arrived_at_customer: "في الطريق",
  on_the_way: "في الطريق", delivered: "اتسلّم", cancelled: "ملغي", rejected: "مرفوض",
};

/** The server must bind deletion and cancellation to the bearer identity and verify the password. */
export type DeletionTicket = { requestId: string; receipt: string };
export const requestDeletion = (reason: string, password: string) => {
  if (!password.trim()) throw new Error("اكتب كلمة المرور لتأكيد هويتك.");
  return storeApi<{ status: string; requestId?: string; receipt?: string; executionDays?: number }>("/store/account-deletion", {
    method: "POST", body: JSON.stringify({ reason, password }),
  });
};
export const cancelDeletion = (t: DeletionTicket) => storeApi<{ status: string }>("/store/account-deletion/cancel", { method: "POST", body: JSON.stringify(t) });
export async function logoutMerchant() {
  const s = await readSession();
  let revoked = false;
  try {
    if (s?.tokens?.accessToken) {
      const res = await timedFetch(`${APP_CONFIG.apiBase}/auth/logout`, { method: "POST", 
        headers: { "content-type": "application/json", authorization: `Bearer ${s.tokens.accessToken}` },
        body: JSON.stringify({ refreshToken: s.tokens.refreshToken }) });
      const reply = res.status === 204 ? {} : await parseApiJson<unknown>(res);
      revoked = res.ok && !failedEnvelope(reply);
    }
  } catch { /* Local logout must work even when the server cannot revoke. */ }
  finally { await Promise.all(["session", "biometric", "inbox", "pushToken", "deletionTicket"].map(removeItem)); }
  return revoked;
}
export const orderAction = (id: string, action: "accept" | "reject") => {
  if (action === "reject") throw new Error("اختار سبب رفض الطلب.");
  return storeApi<{ status: string }>(`/store/orders/${encodeURIComponent(id)}/accept`, { method: "POST", body: "{}" });
};
export const setProductAvailable = (id: string, isAvailable: boolean) =>
  storeApi<Product>(`/store/products/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ isAvailable }) });

export type ProductInput = { name: string; price: number; category?: string | undefined; categoryId?: string | null; description?: string | undefined; isAvailable: boolean; image?: string | undefined; addOns?: { name: string; price: number }[] };
/** Validates merchant product input; price is entered in pounds and sent in piasters. */
export function productPayload(f: { name: string; price: string; category: string; description: string; isAvailable: boolean; image?: string }): ProductInput {
  const name = f.name.trim();
  if (name.length < 2) throw new Error("اكتب اسم المنتج (حرفين على الأقل).");
  const pounds = Number(f.price.replace(",", "."));
  if (!Number.isFinite(pounds) || pounds <= 0) throw new Error("اكتب سعر صحيح أكبر من صفر.");
  return { name, price: Math.round(pounds * 100), category: f.category.trim() || undefined, description: f.description.trim() || undefined, isAvailable: f.isAvailable, image: f.image || undefined };
}
export const createProduct = (p: ProductInput) => storeApi<Product>("/store/products", { method: "POST", body: JSON.stringify(p) });
export const updateProduct = (id: string, p: Partial<ProductInput>) => storeApi<Product>(`/store/products/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(p) });
export const deleteProduct = (id: string) => storeApi<unknown>(`/store/products/${encodeURIComponent(id)}`, { method: "DELETE" });
/** Uploads a photo via POST /store/uploads (JSON data URL); returns the stored URL. */
export async function uploadImage(file: File, kind: "product" | "handover" | "logo" | "cover", orderId?: string): Promise<string> {
  if (kind === "handover" && !orderId) throw new Error("تعذر ربط صورة التسليم بالطلب");
  const prepared = await prepareImage(file);
  const r = await storeApi<{ url?: string }>("/store/uploads", { method: "POST", body: JSON.stringify({ kind, ...(kind === "handover" ? { orderId } : {}), ...prepared }) });
  if (!r?.url || new URL(r.url).protocol !== "https:") throw new Error("تعذر رفع الصورة، حاول مرة أخرى");
  return r.url;
}
export const uploadProductImage = (file: File) => uploadImage(file, "product");

export type Rider = { _id?: string; name?: string; phone?: string; vehicle?: string; location?: { coordinates?: [number, number] }; lat?: number; lng?: number };
export type OrderDetail = Order & {
  fulfillment?: "pickup" | "delivery"; pickupConfirmation?: { enabled: boolean };
  riderId?: string | Rider; rider?: Rider; proofs?: { type?: string; url?: string; at?: string }[]; notes?: string; etaMinutes?: number;
  subtotal?: number; deliveryFee?: number; address?: { label?: string; line1?: string; zoneNameAr?: string };
  statusHistory?: { status: string; at: string }[]; acceptedAt?: string; readyAt?: string; pickedUpAt?: string; deliveredAt?: string;
};
export const getOrder = (id: string) => storeApi<OrderDetail>(`/store/orders/${encodeURIComponent(id)}`);
/** Rider position for an order; needs GET /store/orders/:id/tracking on the server. */
export const getTracking = (id: string) => storeApi<{ rider?: Rider; location?: { lat: number; lng: number }; etaMinutes?: number; status?: string }>(`/store/orders/${encodeURIComponent(id)}/tracking`);
export const markReady = (id: string) => storeApi<{ status: string }>(`/store/orders/${encodeURIComponent(id)}/ready`, { method: "POST", body: "{}" });
/** Handover proof photo when the rider picks up; needs POST /store/orders/:id/handover. */
export const submitHandover = (id: string, photoUrl: string) =>
  storeApi<{ status?: string }>(`/store/orders/${encodeURIComponent(id)}/handover`, { method: "POST", body: JSON.stringify({ photoUrl }) });

export type StoreProfile = { name?: string; description?: string; address?: string; phone?: string; isOpen?: boolean; pausedUntil?: string | null; deliveryFee?: number | undefined; minOrder?: number | undefined; etaMinutes?: number | undefined; categories?: string[]; logo?: string | undefined; cover?: string | undefined; location?: { type: "Point"; coordinates: [number, number] } | null };
export const updateProfile = (p: Partial<StoreProfile>) => storeApi<StoreProfile>("/store/profile", { method: "PATCH", body: JSON.stringify(p) });
