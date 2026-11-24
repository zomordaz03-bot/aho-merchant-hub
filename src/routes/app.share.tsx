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
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "شارك محلك — أهو للتجار" }, { name: "description", content: "رابط ورمز QR لمحلك على أهو." }, { property: "og:title", content: "شارك محلك — أهو للتجار" }, { property: "og:description", content: "رابط ورمز QR لمحلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  const [link, setLink] = useState("");
  const [qr, setQr] = useState("");
  const [name, setName] = useState(tx("محلي"));
  useEffect(() => { void getItem("session").then((s) => {
    const u = (s ? JSON.parse(s) : {})?.user ?? {};
    setName(u.name || tx("محلي"));
    const l = storeLink(u.storeId || u.id || "store"); setLink(l);
    void QRCode.toDataURL(l, { width: 600, margin: 1, color: { dark: "#1e3a8a", light: "#ffffff" } }).then(setQr);
  }); }, []);
  const share = async () => {
    const text = `اطلب من ${name} على أهو 🛵\n${link}`;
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
          <img src={logo} alt="AHO" className="mx-auto size-14 rounded-2xl bg-card" />
          <p className="mt-2 text-xl font-extrabold">{name}</p>
          <p className="text-sm opacity-80">{tx("امسح الكود واطلب على أهو")}</p>
          <div className="mx-auto mt-4 w-56 rounded-2xl bg-card p-3 ring-4 ring-brand-accent">{qr ? <img src={qr} alt={tx("رمز QR لمحلك")} className="w-full" /> : <div className="aspect-square" />}</div>
        </section>
        <p className="break-all rounded-xl bg-muted p-3 text-center text-sm" dir="ltr">{link}</p>
        <div className="grid grid-cols-3 gap-2">
          <Button className="h-12 font-bold" onClick={share}><Share2 /> {tx("شارك")}</Button>
          <Button variant="outline" className="h-12 font-bold" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success(tx("الرابط اتنسخ.")))}><Copy /> {tx("انسخ")}</Button>
          <Button asChild variant="outline" className="h-12 font-bold"><a href={qr} download="aho-store-qr.png"><Download /> {tx("الكود")}</a></Button>
        </div>
        <p className="text-center text-xs text-muted-foreground">{tx("اطبع الكود وحطه على باب المحل أو شاركه على فيسبوك وواتساب.")}</p>
      </div>
    </div>
  );
}
