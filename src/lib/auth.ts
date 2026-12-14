import { parseLoginIdentifier, toLatinDigits } from "./login-identifier";
import { forgotPasswordBody, parseResetTarget, resetPasswordBody, resetTargetText, resetErrorText, resetDelay, RESET_FIELD, type ResetTarget } from "./password-reset";
import { APP_CONFIG } from "@/config/app";
import { setItem, removeItem } from "./storage";
import { parseApiJson, failedEnvelope } from "./api-response";

export class AuthError extends Error {}

export function normalizeId(value: string) {
  const id = parseLoginIdentifier(value);
  return id ? resetTargetText(id) : toLatinDigits(value).trim();
}
export const isEmail = (v: string) => parseLoginIdentifier(v)?.kind === "email";
export const isPhone = (v: string) => parseLoginIdentifier(v)?.kind === "phone";
/** Body field the shared server expects for an email or phone identifier. */
export const idField = (v: string) => (isEmail(v) ? { email: v.toLowerCase() } : { phone: v });

/** Clear Arabic message for every known reason a request can fail. */
export const CODE_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "رقم الموبايل أو كلمة المرور غير صحيحة. راجع البيانات وحاول تاني.",
  PASSWORD_NOT_SET: "الحساب ده مالوش كلمة مرور لسه. اضغط «نسيت كلمة المرور؟» عشان تعمل واحدة.",
  VALIDATION: "البيانات اللي كتبتها مش مكتملة أو مش صحيحة.",
  USER_NOT_FOUND: "مفيش حساب بالرقم ده. اتأكد من الرقم أو سجّل محلك معانا.",
  ACCOUNT_DISABLED: "الحساب ده موقوف. تواصل مع دعم أهو.",
  ACCOUNT_BLOCKED: "الحساب ده موقوف. تواصل مع دعم أهو.",
  ACCOUNT_SUSPENDED: "الحساب ده موقوف مؤقتًا. تواصل مع دعم أهو.",
  ACCOUNT_PENDING: "حسابك لسه تحت المراجعة. هنبلغك أول ما يتفعل.",
  TOO_MANY_REQUESTS: "محاولات كتير ورا بعض. استنى دقايق وحاول تاني.",
  RATE_LIMITED: "محاولات كتير ورا بعض. استنى دقايق وحاول تاني.",
  INVALID_CODE: "الكود غلط. راجعه وحاول تاني.",
  CODE_EXPIRED: "الكود انتهت صلاحيته. اطلب كود جديد.",
};

export function messageFor(status: number, json: { code?: string; message?: string; error?: { code?: string; message?: string } }) {
  const code = json?.code || json?.error?.code;
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code];
  if (status === 401) return CODE_MESSAGES["INVALID_CREDENTIALS"];
  if (status === 403) return CODE_MESSAGES["ACCOUNT_DISABLED"];
  if (status === 404) return CODE_MESSAGES["USER_NOT_FOUND"];
  if (status === 429) return CODE_MESSAGES["TOO_MANY_REQUESTS"];
  if (status >= 500) return "السيرفر عنده مشكلة دلوقتي. حاول تاني بعد شوية.";
  return json?.message || json?.error?.message || "حصل خطأ غير متوقع. حاول تاني.";
}

async function post<T = Record<string, unknown>>(path: string, body: unknown, target?: ResetTarget): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    throw new AuthError("مفيش اتصال بالإنترنت. اتأكد من الواي فاي أو الباقة وحاول تاني.");
  let res: Response;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    res = await fetch(`${APP_CONFIG.apiBase}${path}`, {
      method: "POST", signal: ctrl.signal, credentials: target ? "omit" : "same-origin",
      headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
  } catch (e) {
    throw new AuthError((e as Error)?.name === "AbortError"
      ? "السيرفر اتأخر في الرد. اتأكد من الإنترنت وحاول تاني."
      : "تعذر الاتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني.");
  } finally { clearTimeout(timer); }
  const json = await parseApiJson<{ data?: T; reason?: string; code?: string; message?: string; error?: { reason?: string; code?: string; message?: string } }>(res);
  if (!res.ok || failedEnvelope(json) || Array.isArray(json)) {
    const reason = json.reason ?? json.error?.reason ?? json.code ?? json.error?.code;
    const message = messageFor(res.status, json);
    throw new AuthError(target ? resetErrorText(target, res.status, reason, message) : message);
  }
  return (json?.data ?? json) as T;
}

type LoginData = { user?: { id?: string; name?: string; role?: string; phone?: string }; tokens?: { accessToken?: string; refreshToken?: string } };

export async function merchantLogin(identifier: string, password: string) {
  const id = normalizeId(identifier);
  if (!isEmail(id) && !isPhone(id)) throw new AuthError("اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01) أو إيميل صحيح.");
  if (password.length < 6) throw new AuthError("كلمة المرور قصيرة. اتأكد إنك كتبتها كاملة.");
  const data = await post<LoginData>("/auth/login", { ...idField(id), password });
  if (data.user?.role !== "store") throw new AuthError("الحساب ده مش حساب تاجر. استخدم بيانات حساب محلك.");
  if (typeof data.tokens?.accessToken !== "string" || !data.tokens.accessToken || typeof data.tokens.refreshToken !== "string" || !data.tokens.refreshToken) throw new AuthError("تعذر حفظ جلسة الدخول. حاول تاني.");
  await removeItem("session"); // A new sign-in must never inherit another merchant's private inbox or receipt.
  await setItem("session", JSON.stringify({ user: data.user, tokens: data.tokens, at: Date.now() }));
  return data.user;
}

export async function requestResetCode(identifier: string) {
  const target = parseResetTarget(identifier);
  if (!target) throw new AuthError(RESET_FIELD.invalid);
  const d = await post<{ expiresInSeconds?: number; resendAfterSeconds?: number }>("/auth/forgot-password", forgotPasswordBody(target), target);
  return { expires: d.expiresInSeconds ?? 600, resend: resetDelay(d.resendAfterSeconds) };
}

export async function resetPassword(identifier: string, code: string, newPassword: string) {
  const target = parseResetTarget(identifier);
  if (!target) throw new AuthError(RESET_FIELD.invalid);
  await post("/auth/reset-password", resetPasswordBody(target, code, newPassword), target);
}
