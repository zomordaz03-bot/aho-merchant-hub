import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CONFIG } from "@/config/app";
import { waLink } from "@/lib/merchant-extras";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الشروط والأحكام — AHO Partner" }, { name: "description", content: "الشروط والأحكام لتطبيق AHO Partner." }, { property: "og:title", content: "الشروط والأحكام — AHO Partner" }, { property: "og:description", content: "الشروط والأحكام لتطبيق AHO Partner." }] }),
  component: Page,
});

function Page() {
  const { tx, lang } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-background" dir={lang === "en" ? "ltr" : "rtl"}>
      <PageHeader title={tx("الشروط والأحكام")} back />
      <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
        <p className="text-sm text-muted-foreground">{tx("آخر تحديث: نوفمبر 2026")} </p>
        <p>{tx("باستخدامك تطبيق «AHO Partner» توافق على الشروط التالية.")} </p>
        <h2>{tx("الحساب")} </h2>
        <p>{tx("التطبيق مخصص للمحلات المسجلة على منصة أهو. أنت مسؤول عن سرية بيانات دخولك وعن كل ما يتم من خلال حسابك.")} </p>
        <h2>{tx("المنتجات والأسعار")} </h2>
        <p>{tx("يلتزم التاجر بصحة أسعار ومحتوى المنتجات وتوفرها، وبتجهيز الطلبات المقبولة في الوقت المحدد.")} </p>
        <h2>{tx("الدفع")} </h2>
        <p>{tx("الدفع على المنصة كاش عند الاستلام، وتتم التسويات مع التاجر حسب الاتفاق المبرم مع أهو.")} </p>
        <h2>{tx("إنهاء الخدمة")} </h2>
        <p>{tx("يحق لأهو إيقاف أي حساب يخالف هذه الشروط. ويحق للتاجر حذف حسابه في أي وقت من الإعدادات.")} </p>
        <p>{tx("تواصل معنا:")} <a className="font-bold text-primary" href={`mailto:${APP_CONFIG.supportEmail}`}>{APP_CONFIG.supportEmail}</a> · <a className="font-bold text-primary" dir="ltr" href={`tel:${APP_CONFIG.supportPhone}`}>{APP_CONFIG.supportPhone}</a> · <a className="font-bold text-primary" href={waLink(APP_CONFIG.supportWhatsapp)} target="_blank" rel="noreferrer">WhatsApp</a></p>
      </article>
    </div>
  );
}
