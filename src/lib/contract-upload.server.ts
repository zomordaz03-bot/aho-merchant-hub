import { APP_CONFIG } from "@/config/app";
import { timedFetch } from "./api-error";

/** Confirms the bearer with the Aho server, then derives the merchant id from the accepted token. */
export async function verifyMerchant(token: string): Promise<string> {
  const res = await timedFetch(`${APP_CONFIG.apiBase}/store/profile`, { headers: { authorization: `Bearer ${token}` }, redirect: "manual" });
  if (res.status === 401 || res.status === 403) throw new Error("الجلسة انتهت. سجّل دخولك تاني.");
  if (!res.ok) throw new Error("تعذر التحقق من حسابك الآن. حاول مرة تانية.");
  let sub = "";
  try {
    const p = JSON.parse(Buffer.from((token.split(".")[1] ?? ""), "base64url").toString("utf8"));
    sub = String(p.sub ?? p.storeId ?? p.id ?? "");
  } catch { /* handled below */ }
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(sub)) throw new Error("تعذر التعرف على حساب المتجر.");
  return sub;
}
