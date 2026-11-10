import { APP_CONFIG } from "@/config/app";
import { setItem } from "./storage";

export class AuthError extends Error {}

/** Arabic digits → Latin, trims spaces. */
export const normalizeId = (v: string) =>
  v.trim().replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\s+/g, "");
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const isPhone = (v: string) => /^(01\d{9}|\+?201\d{9})$/.test(v);
/** Body field the shared server expects for an email or phone identifier. */
export const idField = (v: string) => (isEmail(v) ? { email: v.toLowerCase() } : { phone: v });

async function post<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${APP_CONFIG.apiBase}${path}`, {
      method: "POST", credentials: "include",
      headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
  } catch { throw new AuthError("تعذر الاتصال بالخادم. تأكد من الإنترنت وحاول مرة أخرى."); }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) throw new AuthError(json?.message || json?.error?.message || "حدث خطأ، حاول مرة أخرى.");
  return (json?.data ?? json) as T;
}

type LoginData = { user?: { id?: string; name?: string; role?: string; phone?: string }; tokens?: { accessToken?: string; refreshToken?: string } };

export async function merchantLogin(identifier: string, password: string) {
  const id = normalizeId(identifier);
  const data = await post<LoginData>("/auth/login", { ...idField(id), password });
  if (data.user?.role !== "store") throw new AuthError("الحساب ده مش حساب تاجر. استخدم بيانات حساب محلك.");
  await setItem("session", JSON.stringify({ user: data.user, tokens: data.tokens, at: Date.now() }));
  return data.user;
}

export async function requestResetCode(identifier: string) {
  const d = await post<{ expiresInSeconds?: number; resendAfterSeconds?: number }>("/auth/forgot-password", idField(normalizeId(identifier)));
  return { expires: d.expiresInSeconds ?? 600, resend: d.resendAfterSeconds ?? 45 };
}

export async function resetPassword(identifier: string, code: string, newPassword: string) {
  await post("/auth/reset-password", { ...idField(normalizeId(identifier)), code, newPassword });
}
