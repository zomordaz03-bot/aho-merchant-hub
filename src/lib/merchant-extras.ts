import { storeApi, egp, type Order } from "./api";
import { localeFor, translateInterface, type InterfaceLanguage } from "./interface-language";

/** Busy mode: allowed pause lengths in minutes. */
export const PAUSE_OPTIONS = [15, 30, 60] as const;
export function pauseUntil(minutes: number, now = Date.now()): string {
  if (!(PAUSE_OPTIONS as readonly number[]).includes(minutes)) throw new Error("اختار مدة إيقاف صحيحة.");
  return new Date(now + minutes * 60000).toISOString();
}
export const minutesLeft = (until?: string | null, now = Date.now()) => (until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 60000)) : 0);
export const pauseStore = (minutes: number) => storeApi("/store/profile", { method: "PATCH", body: JSON.stringify({ pausedUntil: pauseUntil(minutes) }) });
export const resumeStore = () => storeApi("/store/profile", { method: "PATCH", body: JSON.stringify({ pausedUntil: null }) });

/** Preparation time chosen when accepting an order. */
export const PREP_OPTIONS = [10, 15, 20, 30, 45, 60] as const;
export function validPrep(m: number) {
  if (!Number.isInteger(m) || m < 5 || m > 120) throw new Error("وقت التحضير لازم يكون بين ٥ و١٢٠ دقيقة.");
  return m;
}
export const acceptWithPrep = (id: string, prepMinutes: number) =>
  storeApi<{ status: string }>(`/store/orders/${encodeURIComponent(id)}/accept`, { method: "POST", body: JSON.stringify({ prepMinutes: validPrep(prepMinutes) }) });

/** Loud alarm keeps ringing while any order is still pending. */
export const shouldRing = (orders: Pick<Order, "status">[], enabled: boolean) => enabled && orders.some((o) => o.status === "pending");

export type Wallet = { balance: number; pending: number; nextPayoutAt?: string; payouts: { _id: string; amount: number; method: string; status: string; at: string }[] };
export const WITHDRAW_METHODS = ["vodafone_cash", "instapay", "bank"] as const;
export type WithdrawMethod = (typeof WITHDRAW_METHODS)[number];
export const WITHDRAW_METHOD_AR: Record<WithdrawMethod, string> = { vodafone_cash: "محفظة إلكترونية", instapay: "إنستاباي", bank: "تحويل بنكي" };
/** Merchant asks for a payout; the server verifies balance and the admin dashboard approves it. */
export function validateWithdrawal(amount: number, balance: number, method: string, account: string) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("اكتب مبلغ صحيح أكبر من صفر.");
  // amount * 100 is inexact in floating point (19.99 * 100 = 1998.9999...), so compare with a tolerance.
  const piasters = Math.round(amount * 100);
  if (Math.abs(piasters - amount * 100) > 1e-6) throw new Error("المبلغ لازم يكون بحد أقصى قرشين بعد العلامة.");
  if (amount > balance) throw new Error("المبلغ أكبر من الرصيد المتاح.");
  if (!(WITHDRAW_METHODS as readonly string[]).includes(method)) throw new Error("اختار طريقة التحويل.");
  const acc = account.trim();
  if (acc.length < 5 || acc.length > 64) throw new Error("اكتب رقم المحفظة أو الحساب صح.");
  return { amount: piasters / 100, method: method as WithdrawMethod, account: acc };
}
export const requestWithdrawal = (amount: number, balance: number, method: string, account: string) =>
  storeApi<{ _id?: string; status?: string }>("/store/wallet/withdrawals", { method: "POST", body: JSON.stringify(validateWithdrawal(amount, balance, method, account)) });
export const getWallet = () => storeApi<Wallet>("/store/wallet");
export type Review = { _id: string; rating: number; comment?: string; customerName?: string; createdAt: string; reply?: string; orderNumber?: string };
export const getReviews = () => storeApi<Review[]>("/store/reviews");
export const replyReview = (id: string, reply: string) => {
  const r = reply.trim();
  if (r.length < 2) throw new Error("اكتب رد قصير على الأقل.");
  return storeApi(`/store/reviews/${encodeURIComponent(id)}/reply`, { method: "POST", body: JSON.stringify({ reply: r.slice(0, 500) }) });
};
export type Announcement = { _id: string; title: string; body: string; createdAt: string };
export const getAnnouncements = () => storeApi<Announcement[]>("/store/announcements");

/** Product add-ons: one per line, "name - price". */
export type AddOn = { name: string; price: number };
export function parseAddOns(text: string): AddOn[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.+?)\s*[-–:]\s*([\d.,٠-٩]+)$/);
    if (!m) return { name: l, price: 0 };
    const n = Number(m[2]!.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(",", "."));
    if (!Number.isFinite(n) || n < 0) throw new Error(`سعر الإضافة «${m[1]}» مش صحيح.`);
    return { name: m[1]!.trim(), price: Math.round(n * 100) };
  });
}
export const addOnsText = (a?: AddOn[]) => (a ?? []).map((x) => (x.price ? `${x.name} - ${x.price / 100}` : x.name)).join("\n");

/** WhatsApp link for an Egyptian number. */
export const waLink = (phone: string, text = "") => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "20")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Kitchen ticket text for printing or sharing to a printer app. */
export function kitchenTicket(o: Order & { notes?: string }, store?: string, lang: InterfaceLanguage = "ar") {
  const tx = (text: string) => translateInterface(text, lang);
  return [store ?? (lang === "en" ? "AHO Partner" : "AHO Partner"), `${tx("طلب رقم")} ${o.orderNumber}`, new Date(o.createdAt).toLocaleString(localeFor(lang)), "----------------",
    ...o.items.map((i) => `${i.quantity.toLocaleString(localeFor(lang))} × ${i.name}  ${egp(i.price * i.quantity, lang)}`), "----------------",
    o.notes ? `${tx("ملاحظة:")} ${o.notes}` : "", `${tx("الإجمالي:")} ${egp(o.total, lang)} (${tx(o.paymentMethod === "cash" ? "كاش" : "أونلاين")})`].filter(Boolean).join("\n");
}
export async function printTicket(text: string, lang: InterfaceLanguage = "ar") {
  const { isNative } = await import("./native");
  if (isNative()) { const { Share } = await import("@capacitor/share"); await Share.share({ title: translateInterface("بون الطلب", lang), text }); return; }
  const w = window.open("", "_blank", "width=380,height=600");
  if (!w) throw new Error("المتصفح منع فتح نافذة الطباعة.");
  w.document.write(`<pre lang="${lang}" dir="${lang === "en" ? "ltr" : "rtl"}" style="font:16px monospace;white-space:pre-wrap">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>`);
  w.document.close(); w.print();
}
