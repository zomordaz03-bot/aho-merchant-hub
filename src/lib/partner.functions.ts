import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Merchant sign-up requests go to the same partner inbox the customer app uses.
const PARTNER_ENDPOINT = "https://aho-2026-daqa.lovable.app/api/public/partner";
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

export const sendPartnerRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => PartnerSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const res = await fetch(PARTNER_ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, notes: ["[تطبيق التاجر]", data.notes].filter(Boolean).join(" ") }) });
      const json = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: res.ok, message: json.message || (res.ok ? "استلمنا طلبك وهنتواصل معاك قريب." : "تعذر إرسال الطلب، حاول مرة أخرى.") };
    } catch {
      return { ok: false, message: "تعذر الاتصال بالخادم، حاول مرة أخرى." };
    }
  });
