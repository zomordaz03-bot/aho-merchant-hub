import { APP_CONFIG } from "@/config/app";
import { getItem, setItem, removeItem } from "./storage";

export class SessionExpired extends Error {}

type Session = { user?: unknown; tokens?: { accessToken?: string; refreshToken?: string } };
async function readSession(): Promise<Session | null> {
  const s = await getItem("session");
  try { return s ? (JSON.parse(s) as Session) : null; } catch { return null; }
}

let inflight: Promise<Session | "invalid" | "offline"> | null = null;
/** Renews the 1-hour access token with the 30-day refresh token. Only a server rejection ends the session. */
function refresh(s: Session) {
  inflight ??= (async () => {
    const rt = s.tokens?.refreshToken;
    if (!rt) return "invalid" as const;
    const res = await fetch(`${APP_CONFIG.apiBase}/auth/refresh`, {
      method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: rt }),
    }).catch(() => null);
    if (!res) return "offline" as const;
    if (res.status === 401 || res.status === 403) return "invalid" as const;
    const j = await res.json().catch(() => ({}));
    const tokens = j?.data?.tokens ?? j?.tokens ?? j?.data ?? j;
    if (!res.ok || !tokens?.accessToken) return "offline" as const;
    const next = { ...s, tokens: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken ?? rt } };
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
    if (r === "invalid") { await removeItem("session"); throw new SessionExpired(); }
    if (r === "offline") throw new Error("تعذر الاتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني.");
    s = r;
  };
  if (expiresSoon(s.tokens.accessToken)) await renew();
  const call = (tok: string) => fetch(`${APP_CONFIG.apiBase}${path}`, {
    ...init, credentials: "include",
    headers: { "content-type": "application/json", authorization: `Bearer ${tok}`, ...(init.headers || {}) },
  }).catch(() => { throw new Error("تعذر الاتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني."); });
  const token = () => { const value = s?.tokens?.accessToken; if (!value) throw new SessionExpired(); return value; };
  let res = await call(token());
  if (res.status === 401) { await renew(); res = await call(token()); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j?.ok === false) throw new Error(j?.error?.message || j?.message || "تعذر تحميل البيانات. حاول تاني.");
  return (j?.data ?? j) as T;
}

/** Reuses the shared session and refresh without creating a second sign-in. */
export async function merchantAccessToken(): Promise<string> {
  await storeApi("/store/profile");
  const s = await readSession();
  const token = s?.tokens?.accessToken;
  if (!token) throw new SessionExpired();
  return token;
}

export const egp = (piasters: number) => `${(piasters / 100).toLocaleString("ar-EG")} ج.م`;

export type Order = { _id: string; orderNumber: string; status: string; total: number; createdAt: string; paymentMethod?: string;
  items: { name: string; quantity: number; price: number }[]; customerId?: { phone?: string } };
export type Product = { _id: string; name: string; description?: string; price: number; category?: string; isAvailable?: boolean; image?: string; images?: string[] };

export const STATUS_AR: Record<string, string> = {
  pending: "جديد", accepted: "مقبول", confirmed: "مؤكد", preparing: "بيتجهز", ready: "جاهز", picked_up: "مع المندوب",
  on_the_way: "في الطريق", delivered: "اتسلّم", cancelled: "ملغي", rejected: "مرفوض",
};

/** Merchant account deletion on the shared server (same flow as aho-eg.com/delete-account). */
export type DeletionTicket = { requestId: string; receipt: string };
async function publicPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${APP_CONFIG.apiBase}/public/account-deletion${path}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }).catch(() => { throw new Error("تعذر الاتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني."); });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j?.ok === false) throw new Error(j?.message || j?.error?.message || "تعذر إرسال الطلب. حاول تاني.");
  return (j?.data ?? {}) as T;
}
export const requestDeletion = (phone: string, reason: string) =>
  publicPost<{ status: string; requestId?: string; receipt?: string; executionDays?: number }>("", { role: "merchant", phone, reason });
export const cancelDeletion = (t: DeletionTicket) => publicPost<{ status: string }>("/cancel", t);

export const orderAction = (id: string, action: "accept" | "reject") =>
  storeApi<{ status: string }>(`/store/orders/${id}/${action}`, { method: "POST", body: "{}" });
export const setProductAvailable = (id: string, isAvailable: boolean) =>
  storeApi<Product>(`/store/products/${id}`, { method: "PATCH", body: JSON.stringify({ isAvailable }) });
