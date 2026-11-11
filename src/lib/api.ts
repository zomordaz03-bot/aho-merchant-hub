import { APP_CONFIG } from "@/config/app";
import { getItem, setItem, removeItem } from "./storage";

export class SessionExpired extends Error {}

type Session = { user?: unknown; tokens?: { accessToken?: string; refreshToken?: string } };
async function readSession(): Promise<Session | null> {
  const s = await getItem("session");
  try { return s ? (JSON.parse(s) as Session) : null; } catch { return null; }
}

async function refresh(s: Session) {
  const rt = s.tokens?.refreshToken;
  if (!rt) return null;
  const res = await fetch(`${APP_CONFIG.apiBase}/auth/refresh`, {
    method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: rt }),
  }).catch(() => null);
  if (!res?.ok) return null;
  const j = await res.json().catch(() => ({}));
  const tokens = j?.data?.tokens ?? j?.tokens ?? j?.data;
  if (!tokens?.accessToken) return null;
  const next = { ...s, tokens: { ...s.tokens, ...tokens } };
  await setItem("session", JSON.stringify(next));
  return next;
}

/** Authenticated call to the shared Aho server using the app's own sign-in (no second login). */
export async function storeApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  let s = await readSession();
  if (!s?.tokens?.accessToken) throw new SessionExpired();
  const call = (tok: string) => fetch(`${APP_CONFIG.apiBase}${path}`, {
    ...init, credentials: "include",
    headers: { "content-type": "application/json", authorization: `Bearer ${tok}`, ...(init.headers || {}) },
  });
  let res = await call(s.tokens.accessToken);
  if (res.status === 401) {
    s = await refresh(s);
    if (!s?.tokens?.accessToken) { await removeItem("session"); throw new SessionExpired(); }
    res = await call(s.tokens.accessToken);
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j?.ok === false) throw new Error(j?.error?.message || j?.message || "تعذر تحميل البيانات. حاول تاني.");
  return (j?.data ?? j) as T;
}

export const egp = (piasters: number) => `${(piasters / 100).toLocaleString("ar-EG")} ج.م`;

export type Order = { _id: string; orderNumber: string; status: string; total: number; createdAt: string; paymentMethod?: string;
  items: { name: string; quantity: number; price: number }[]; customerId?: { phone?: string } };
export type Product = { _id: string; name: string; description?: string; price: number; category?: string; isAvailable?: boolean; image?: string; images?: string[] };

export const STATUS_AR: Record<string, string> = {
  pending: "جديد", accepted: "مقبول", confirmed: "مؤكد", preparing: "بيتجهز", ready: "جاهز", picked_up: "مع المندوب",
  on_the_way: "في الطريق", delivered: "اتسلّم", cancelled: "ملغي", rejected: "مرفوض",
};
