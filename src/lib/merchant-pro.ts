import { APP_CONFIG } from "@/config/app";
import { storeApi, type Order, type Product } from "./api";
import { localeFor, translateInterface, type InterfaceLanguage } from "./interface-language";

/* ---------- Opening hours ---------- */
export const DAYS_AR = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"] as const;
export type DayHours = { day: number; open: string; close: string; closed: boolean };
export type Schedule = { auto: boolean; days: DayHours[]; holidays: string[] };
export const defaultSchedule = (): Schedule => ({ auto: true, holidays: [], days: DAYS_AR.map((_, day) => ({ day, open: "10:00", close: "23:00", closed: false })) });
const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** True when the schedule says the store is open at `at`; supports hours past midnight (e.g. 18:00–02:00). */
export function isOpenAt(s: Schedule, at = new Date()): boolean {
  if (s.holidays.includes(ymd(at))) return false;
  const now = at.getHours() * 60 + at.getMinutes();
  const today = s.days.find((d) => d.day === at.getDay());
  if (today && !today.closed) {
    const o = mins(today.open), c = mins(today.close);
    if (c > o ? now >= o && now < c : now >= o) return true;
  }
  const y = s.days.find((d) => d.day === (at.getDay() + 6) % 7);
  if (y && !y.closed && mins(y.close) <= mins(y.open) && now < mins(y.close)) {
    const prev = new Date(at); prev.setDate(at.getDate() - 1);
    return !s.holidays.includes(ymd(prev));
  }
  return false;
}
export function validateSchedule(s: Schedule) {
  for (const d of s.days) if (!d.closed && d.open === d.close) throw new Error(`مواعيد يوم ${DAYS_AR[d.day]} مش صحيحة.`);
  return s;
}
export const getSchedule = () => storeApi<Schedule>("/store/hours");
export const saveSchedule = (s: Schedule) => storeApi<Schedule>("/store/hours", { method: "PUT", body: JSON.stringify(validateSchedule(s)) });

/* ---------- Products ---------- */
export type Badge = "bestseller" | "new";
export const BADGE_AR: Record<Badge, string> = { bestseller: "الأكثر مبيعًا", new: "جديد" };
export type ProProduct = Product & { badges?: Badge[]; sortOrder?: number; availableAt?: string | null };
/** Start of the next day (local time) — when an "out for today" product comes back. */
export const tomorrowStart = (now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); return d.toISOString(); };
export const outUntilTomorrow = (id: string) => storeApi(`/store/products/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ isAvailable: false, availableAt: tomorrowStart() }) });
export const setBadges = (id: string, badges: Badge[]) => storeApi(`/store/products/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ badges }) });
export const saveOrder = (ids: string[]) => storeApi("/store/products/sort", { method: "PUT", body: JSON.stringify({ ids }) });
export const sortProducts = <T extends ProProduct>(l: T[]) => [...l].sort((a, b) => (a.sortOrder ?? 1e9) - (b.sortOrder ?? 1e9));
export function move<T>(l: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir; if (j < 0 || j >= l.length) return l;
  const n = [...l]; const from = n[i], to = n[j]; if (from === undefined || to === undefined) return l; [n[i], n[j]] = [to, from]; return n;
}

/* ---------- Coupons & combos ---------- */
export type CouponKind = "percent" | "free_delivery" | "bogo";
export const COUPON_AR: Record<CouponKind, string> = { percent: "خصم بنسبة", free_delivery: "توصيل مجاني", bogo: "اشتري ١ وخد ١" };
export type Coupon = { _id: string; code: string; kind: CouponKind; value?: number; startsAt: string; endsAt: string; active: boolean; productId?: string };
export function validateCoupon(c: Omit<Coupon, "_id" | "active">) {
  const code = c.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,15}$/.test(code)) throw new Error("كود الخصم لازم يكون من ٣ لـ ١٥ حرف إنجليزي أو رقم.");
  if (c.kind === "percent" && !(Number.isInteger(c.value) && typeof c.value === "number" && c.value >= 5 && c.value <= 90)) throw new Error("نسبة الخصم لازم تكون بين ٥٪ و٩٠٪.");
  if (c.kind === "bogo" && !c.productId) throw new Error("اختار المنتج اللي عليه العرض.");
  if (!(Date.parse(c.endsAt) > Date.parse(c.startsAt))) throw new Error("تاريخ نهاية العرض لازم يكون بعد البداية.");
  return { ...c, code, value: c.kind === "percent" ? c.value : undefined };
}
export const couponLive = (c: Coupon, now = Date.now()) => c.active && Date.parse(c.startsAt) <= now && now < Date.parse(c.endsAt);
export const getCoupons = () => storeApi<Coupon[]>("/store/coupons");
export const createCoupon = (c: Omit<Coupon, "_id" | "active">) => storeApi<Coupon>("/store/coupons", { method: "POST", body: JSON.stringify(validateCoupon(c)) });
export const toggleCoupon = (id: string, active: boolean) => storeApi(`/store/coupons/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ active }) });
export const deleteCoupon = (id: string) => storeApi(`/store/coupons/${encodeURIComponent(id)}`, { method: "DELETE" });

export type Combo = { _id: string; name: string; productIds: string[]; price: number };
export function comboSaving(productIds: string[], price: number, products: Pick<Product, "_id" | "price">[]) {
  const full = productIds.reduce((s, id) => s + (products.find((p) => p._id === id)?.price ?? 0), 0);
  if (productIds.length < 2) throw new Error("الكومبو لازم يكون فيه منتجين على الأقل.");
  if (!(price > 0 && price < full)) throw new Error("سعر الكومبو لازم يكون أقل من مجموع أسعار المنتجات.");
  return full - price;
}
export const getCombos = () => storeApi<Combo[]>("/store/combos");
export const createCombo = (c: Omit<Combo, "_id">) => storeApi<Combo>("/store/combos", { method: "POST", body: JSON.stringify(c) });
export const deleteCombo = (id: string) => storeApi(`/store/combos/${encodeURIComponent(id)}`, { method: "DELETE" });

/* ---------- Share ---------- */
export const storeLink = (storeId: string) => `${APP_CONFIG.website}/store/${encodeURIComponent(storeId)}`;

/* ---------- Reports ---------- */
export const REJECT_REASONS = ["صنف خلص", "زحمة جدًا", "المحل هيقفل", "العنوان بعيد", "سبب تاني"] as const;
export type ReportOrder = Order & { rejectReason?: string; acceptedAt?: string; readyAt?: string; prepMinutes?: number };
export type DailyReport = { orders: number; delivered: number; rejected: number; late: number; sales: number; rejectRate: number; top: { name: string; qty: number }[]; reasons: { reason: string; count: number }[] };
/** Summary for one calendar day; "late" = ready after the promised prep time. */
export function dailyReport(list: ReportOrder[], day = new Date()): DailyReport {
  const key = ymd(day);
  const os = list.filter((o) => ymd(new Date(o.createdAt)) === key);
  const delivered = os.filter((o) => o.status === "delivered");
  const rejected = os.filter((o) => o.status === "rejected" || o.status === "cancelled");
  const late = os.filter((o) => o.acceptedAt && o.readyAt && Date.parse(o.readyAt) - Date.parse(o.acceptedAt) > (o.prepMinutes ?? 30) * 60000);
  const qty = new Map<string, number>();
  for (const o of delivered) for (const i of o.items ?? []) qty.set(i.name, (qty.get(i.name) ?? 0) + i.quantity);
  const rs = new Map<string, number>();
  for (const o of rejected) rs.set(o.rejectReason ?? "بدون سبب", (rs.get(o.rejectReason ?? "بدون سبب") ?? 0) + 1);
  return {
    orders: os.length, delivered: delivered.length, rejected: rejected.length, late: late.length,
    sales: delivered.reduce((s, o) => s + o.total, 0), rejectRate: os.length ? Math.round((rejected.length / os.length) * 100) : 0,
    top: [...qty].map(([name, q]) => ({ name, qty: q })).sort((a, b) => b.qty - a.qty).slice(0, 5),
    reasons: [...rs].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
  };
}
export const csvCell = (v: unknown) => {
  const text = String(v ?? "");
  const safe = /^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};
/** CSV with a BOM so Excel opens Arabic correctly. */
export function ordersCsv(list: ReportOrder[], lang: InterfaceLanguage = "ar") {
  const tx = (text: string) => translateInterface(text, lang);
  const rows = [["رقم الطلب", "التاريخ", "الحالة", "الإجمالي (ج.م)", "الدفع", "سبب الرفض"].map(tx),
    ...list.map((o) => [o.orderNumber, new Date(o.createdAt).toLocaleString(localeFor(lang)), o.status, (o.total / 100).toFixed(2), o.paymentMethod ?? "", tx(o.rejectReason ?? "")])];
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
export async function exportFile(name: string, content: string, mime: string) {
  const { isNative } = await import("./native");
  if (isNative()) { const { Share } = await import("@capacitor/share"); await Share.share({ title: name, text: content }); return; }
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const rejectWithReason = (id: string, reason: string) => {
  if (!reason.trim()) throw new Error("اختار سبب الرفض.");
  return storeApi(`/store/orders/${encodeURIComponent(id)}/reject`, { method: "POST", body: JSON.stringify({ reason }) });
};

/* ---------- Order chat & edits ---------- */
export type ChatMsg = { _id: string; from: "store" | "customer"; text: string; at: string };
export const getMessages = (id: string) => storeApi<ChatMsg[]>(`/store/orders/${encodeURIComponent(id)}/messages`);
export const sendMessage = (id: string, text: string) => {
  const t = text.trim(); if (!t) throw new Error("اكتب رسالة.");
  return storeApi<ChatMsg>(`/store/orders/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ text: t.slice(0, 500) }) });
};
export const QUICK_MSGS = ["الصنف ده خلص، أبدّله بحاجة تانية؟", "الطلب هيتأخر ١٠ دقايق، معلش.", "الطلب جاهز وفي الطريق."];
export type OrderChange = { index: number; action: "remove" | "replace"; name?: string; price?: number };
export function validateChanges(items: { name: string }[], ch: OrderChange[]) {
  if (!ch.length) throw new Error("مفيش تعديل.");
  if (ch.filter((c) => c.action === "remove").length >= items.length) throw new Error("مينفعش تشيل كل الأصناف — ارفض الطلب بدل كده.");
  for (const c of ch) if (c.action === "replace" && (!c.name?.trim() || !(typeof c.price === "number" && c.price >= 0))) throw new Error("اكتب اسم وسعر البديل.");
  return ch;
}
export const proposeChanges = (id: string, items: { name: string }[], ch: OrderChange[]) =>
  storeApi(`/store/orders/${encodeURIComponent(id)}/modify`, { method: "POST", body: JSON.stringify({ changes: validateChanges(items, ch) }) });

/* ---------- Complaints ---------- */
export type Complaint = { _id: string; orderNumber?: string; type: "complaint" | "return"; text: string; status: "open" | "in_progress" | "resolved"; reply?: string; createdAt: string };
export const COMPLAINT_STATUS_AR = { open: "جديدة", in_progress: "جاري الحل", resolved: "اتحلت" } as const;
export const getComplaints = () => storeApi<Complaint[]>("/store/complaints");
export const updateComplaint = (id: string, p: { status: Complaint["status"]; reply?: string }) => storeApi(`/store/complaints/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(p) });

/* ---------- Forced update ---------- */
export function isOutdated(current: string, min: string) {
  const a = current.split(".").map(Number), b = min.split(".").map(Number);
  for (let i = 0; i < 3; i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d < 0; }
  return false;
}
export function safeUpdateUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !["play.google.com", "apps.apple.com", "www.aho-eg.com", "aho-eg.com"].includes(url.hostname)) return undefined;
    return url.href;
  } catch { return undefined; }
}
export async function checkUpdate(): Promise<{ required: boolean; url?: string }> {
  const r = await fetch(`${APP_CONFIG.apiBase}/app/merchant/version`).catch(() => null);
  if (!r?.ok) return { required: false };
  const j = await r.json().catch(() => ({}));
  const d = j?.data ?? j;
  const url = safeUpdateUrl(d?.storeUrl);
  return { required: typeof d?.minVersion === "string" && isOutdated(APP_CONFIG.version, d.minVersion), ...(url ? { url } : {}) };
}

/* ---------- Appearance ---------- */
export type Theme = "system" | "light" | "dark";
export type FontScale = "normal" | "large" | "xlarge";
export const FONT_PX: Record<FontScale, number> = { normal: 16, large: 18, xlarge: 20 };
export function applyAppearance(theme: Theme, font: FontScale) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.fontSize = `${FONT_PX[font] ?? 16}px`;
}
