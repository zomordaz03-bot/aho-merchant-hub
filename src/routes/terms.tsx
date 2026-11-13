import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الشروط والأحكام — أهو للتجار" }, { name: "description", content: "الشروط والأحكام لتطبيق أهو للتجار." }, { property: "og:title", content: "الشروط والأحكام — أهو للتجار" }, { property: "og:description", content: "الشروط والأحكام لتطبيق أهو للتجار." }] }),
  component: Page,
});

function Page() {
  return (
    <div className="flex min-h-dvh flex-col bg-background" dir="rtl">
      <PageHeader title="الشروط والأحكام" back />
      <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
        <p className="text-sm text-muted-foreground">آخر تحديث: نوفمبر 2026</p>
        <p>باستخدامك تطبيق «أهو للتجار» توافق على الشروط التالية.</p>
        <h2>الحساب</h2>
        <p>التطبيق مخصص للمحلات المسجلة على منصة أهو. أنت مسؤول عن سرية بيانات دخولك وعن كل ما يتم من خلال حسابك.</p>
        <h2>المنتجات والأسعار</h2>
        <p>يلتزم التاجر بصحة أسعار ومحتوى المنتجات وتوفرها، وبتجهيز الطلبات المقبولة في الوقت المحدد.</p>
        <h2>الدفع</h2>
        <p>الدفع على المنصة كاش عند الاستلام، وتتم التسويات مع التاجر حسب الاتفاق المبرم مع أهو.</p>
        <h2>إنهاء الخدمة</h2>
        <p>يحق لأهو إيقاف أي حساب يخالف هذه الشروط. ويحق للتاجر حذف حسابه في أي وقت من الإعدادات.</p>
        <p>تواصل معنا: <a className="font-bold text-primary" href={`mailto:${APP_CONFIG.supportEmail}`}>{APP_CONFIG.supportEmail}</a> · <a className="font-bold text-primary" href={APP_CONFIG.website}>aho-eg.com</a></p>
      </article>
    </div>
  );
}
