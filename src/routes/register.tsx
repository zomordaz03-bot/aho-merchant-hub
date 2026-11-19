import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { AuthShell, inputCls } from "@/components/AuthShell";
import { useI18n, type TKey } from "@/lib/i18n";
import { isPhone, normalizeId } from "@/lib/auth";
import { sendPartnerRequest } from "@/lib/partner.functions";
import { isNative } from "@/lib/native";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [
    { title: "سجّل محلك — أهو للتجار" }, { name: "description", content: "قدّم طلب انضمام محلك أو مطعمك أو صيدليتك لأهو." },
    { property: "og:title", content: "سجّل محلك — أهو للتجار" }, { property: "og:description", content: "قدّم طلب انضمام محلك أو مطعمك أو صيدليتك لأهو." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Register,
});

const TYPES = ["restaurant", "market", "pharmacy", "cafe", "bakery", "other"] as const;

function Register() {
  const { t } = useI18n();
  const hostedSend = useServerFn(sendPartnerRequest);
  const [f, setF] = useState({ businessName: "", name: "", phone: "", whatsapp: "", city: "", businessType: "restaurant" as (typeof TYPES)[number] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const phone = normalizeId(f.phone), whatsapp = normalizeId(f.whatsapp || f.phone);
    if (f.businessName.trim().length < 2 || f.name.trim().length < 2) return setError(t("fillAll"));
    if (!isPhone(phone) || !isPhone(whatsapp)) return setError(t("badPhone"));
    setBusy(true); setError("");
    try {
      const r = await hostedSend({
        data: { ...f, phone, whatsapp, city: f.city || undefined },
        fetch: (url, init) => fetch(isNative() ? new URL(String(url), APP_CONFIG.appServiceOrigin).href : url, init),
      });
      if (r.ok) setDone(r.message); else setError(r.message);
    } catch { setError(t("genericError")); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell back title={done ? t("regDone") : t("regTitle")} desc={done ? undefined : t("regDesc")}>
      {done ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto size-14 text-primary" />
          <p className="text-muted-foreground">{done}</p>
          <Button asChild size="lg" className="h-12 w-full font-bold"><Link to="/login">{t("backToLogin")}</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <label className="block text-sm font-semibold">{t("storeName")}<input className={inputCls} value={f.businessName} onChange={set("businessName")} disabled={busy} /></label>
          <label className="block text-sm font-semibold">{t("ownerName")}<input className={inputCls} autoComplete="name" value={f.name} onChange={set("name")} disabled={busy} /></label>
          <label className="block text-sm font-semibold">{t("bizType")}
            <select className={inputCls} value={f.businessType} onChange={set("businessType")} disabled={busy}>
              {TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}` as TKey)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">{t("phone")}<input className={inputCls} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="01xxxxxxxxx" value={f.phone} onChange={set("phone")} disabled={busy} /></label>
          <label className="block text-sm font-semibold">{t("whatsapp")}<input className={inputCls} dir="ltr" inputMode="tel" placeholder={t("sameAsPhone")} value={f.whatsapp} onChange={set("whatsapp")} disabled={busy} /></label>
          <label className="block text-sm font-semibold">{t("city")}<input className={inputCls} value={f.city} onChange={set("city")} disabled={busy} /></label>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full text-base font-bold" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{t("sendRequest")}</Button>
        </form>
      )}
    </AuthShell>
  );
}
