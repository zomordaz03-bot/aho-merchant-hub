import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { getItem } from "@/lib/storage";
import { storeLink } from "@/lib/merchant-pro";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/app/share")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "شارك محلك — AHO Partner" }, { name: "description", content: "رابط ورمز QR لمحلك على أهو." }, { property: "og:title", content: "شارك محلك — AHO Partner" }, { property: "og:description", content: "رابط ورمز QR لمحلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [qr, setQr] = useState("");
  const [name, setName] = useState(tx("محلي"));
  useEffect(() => { void getItem("session").then((s) => {
    const u = (s ? JSON.parse(s) : {})?.user ?? {};
    setName(u.name || tx("محلي"));
    const id = u.storeId || u.id;
    if (typeof id !== "string" || !id.trim()) { setError(tx("الخدمة غير متاحة حاليًا.")); return; }
    const l = storeLink(id); setLink(l);
    void QRCode.toDataURL(l, { width: 600, margin: 1, color: { dark: "#1e3a8a", light: "#ffffff" } }).then(setQr).catch(() => setError(tx("الخدمة غير متاحة حاليًا.")));
  }).catch(() => setError(tx("الخدمة غير متاحة حاليًا."))); }, []);
  const share = async () => {
    if (!link || !qr || error) return;
    const text = lang === "en" ? `Order from ${name} on AHO 🛵\n${link}` : `اطلب من ${name} على أهو 🛵\n${link}`;
    const { isNative } = await import("@/lib/native");
    if (isNative()) { const { Share } = await import("@capacitor/share"); await Share.share({ title: name, text, url: link }); }
    else if (navigator.share) await navigator.share({ title: name, text, url: link }).catch(() => {});
    else { await navigator.clipboard.writeText(text); toast.success(tx("الرابط اتنسخ.")); }
  };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("شارك محلك")} back />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <section className="rounded-3xl bg-brand p-6 text-center text-brand-foreground shadow-brand">
          {lang === "ar" ? <img src={logo} alt="AHO" className="mx-auto size-14 rounded-2xl bg-card" /> : <span className="text-xl font-extrabold text-brand-accent">AHO</span>}
          <p className="mt-2 text-xl font-extrabold">{name}</p>
          <p className="text-sm opacity-80">{tx("امسح الكود واطلب على أهو")}</p>
          <div className="mx-auto mt-4 w-56 rounded-2xl bg-card p-3 ring-4 ring-brand-accent">{qr ? <img src={qr} alt={tx("رمز QR لمحلك")} className="w-full" /> : <div className="aspect-square" />}</div>
        </section>
        {error && <p role="alert" className="text-center text-sm text-destructive">{te(error)}</p>}
        <p className="break-all rounded-xl bg-muted p-3 text-center text-sm" dir="ltr">{link}</p>
        <div className="grid grid-cols-3 gap-2">
          <Button className="h-12 font-bold" disabled={!qr || !!error} onClick={() => void share().catch(() => toast.error(tx("الخدمة غير متاحة حاليًا.")))}><Share2 /> {tx("شارك")}</Button>
          <Button variant="outline" disabled={!qr || !!error} className="h-12 font-bold" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success(tx("الرابط اتنسخ."))).catch(() => toast.error(tx("الخدمة غير متاحة حاليًا.")))}><Copy /> {tx("انسخ")}</Button>
          <Button asChild variant="outline" disabled={!qr || !!error} className="h-12 font-bold"><a href={qr || undefined} aria-disabled={!qr || !!error} onClick={(e) => { if (!qr || error) e.preventDefault(); }} download="aho-store-qr.png"><Download /> {tx("الكود")}</a></Button>
        </div>
        <p className="text-center text-xs text-muted-foreground">{tx("اطبع الكود وحطه على باب المحل أو شاركه على فيسبوك وواتساب.")}</p>
      </div>
    </div>
  );
}
