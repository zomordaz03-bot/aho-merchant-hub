import { z } from "zod";
import { APP_CONFIG } from "@/config/app";
import { timedFetch } from "./api-error";
import { failedEnvelope, parseApiJson } from "./api-response";

const PHONE = /^\+?\d{10,15}$/;
export const PartnerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(PHONE),
  whatsapp: z.string().trim().regex(PHONE),
  businessType: z.enum(["market", "restaurant", "pharmacy", "cafe", "bakery", "other"]),
  businessName: z.string().trim().min(2).max(100),
  city: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(500).optional(),
});

/** Sends the join request straight to the official Aho API, which allows the app and web origins. */
export async function submitPartnerRequest(input: unknown): Promise<{ ok: boolean; message: string }> {
  const parsed = PartnerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "راجع البيانات: الاسم، ورقم موبايل وواتساب صحيحين، ونوع النشاط." };
  const data = parsed.data;
  try {
    const res = await timedFetch(`${APP_CONFIG.apiBase}/public/partner`, {
      method: "POST", credentials: "omit", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...data, notes: ["[تطبيق التاجر]", data.notes].filter(Boolean).join(" ") }),
    });
    const json = await parseApiJson<{ message?: string }>(res).catch(() => null);
    const ok = res.ok && !!json && !failedEnvelope(json);
    return { ok, message: ok ? "استلمنا طلبك وهنتواصل معاك قريب." : "تعذر إرسال الطلب، حاول مرة أخرى." };
  } catch {
    return { ok: false, message: "تعذر الاتصال بالخادم. راجع الإنترنت وحاول مرة أخرى." };
  }
}
