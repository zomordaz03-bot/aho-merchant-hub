import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CONFIG } from "@/config/app";
import { waLink } from "@/lib/merchant-extras";
import { Mail, MessageCircle, Phone } from "lucide-react";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الدعم — AHO Partner" }, { name: "description", content: "الدعم لتطبيق AHO Partner." }, { property: "og:title", content: "الدعم — AHO Partner" }, { property: "og:description", content: "الدعم لتطبيق AHO Partner." }] }),
  component: Page,
});

function Page() {
  const { tx, lang } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-background" dir={lang === "en" ? "ltr" : "rtl"}>
      <PageHeader title={tx("الدعم")} back />
      <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
        <p>{tx("فريق أهو جاهز يساعدك في أي مشكلة في الطلبات أو المنتجات أو حسابك.")} </p>
        <a className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-primary-foreground" href={`tel:${APP_CONFIG.supportPhone}`}><Phone className="size-5" />{tx("اتصل بالدعم")}<span dir="ltr">{APP_CONFIG.supportPhone}</span></a>
        <a className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-card font-bold" href={waLink(APP_CONFIG.supportWhatsapp)} target="_blank" rel="noreferrer"><MessageCircle className="size-5" />{tx("واتساب الدعم")}<span dir="ltr">{APP_CONFIG.supportWhatsapp}</span></a>
        <a className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-card font-bold" href={`mailto:${APP_CONFIG.supportEmail}`}><Mail className="size-5" />{tx("راسلنا على الإيميل")}</a>
        <p className="text-sm text-muted-foreground">{tx("نخدم المنصورة وطلخا وميت غمر والسنبلاوين وكل مراكز الدقهلية.")} </p>
      </article>
    </div>
  );
}
