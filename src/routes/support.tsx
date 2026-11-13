import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الدعم — أهو للتجار" }, { name: "description", content: "الدعم لتطبيق أهو للتجار." }, { property: "og:title", content: "الدعم — أهو للتجار" }, { property: "og:description", content: "الدعم لتطبيق أهو للتجار." }] }),
  component: Page,
});

function Page() {
  return (
    <div className="flex min-h-dvh flex-col bg-background" dir="rtl">
      <PageHeader title="الدعم" back />
      <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
        <p>فريق أهو جاهز يساعدك في أي مشكلة في الطلبات أو المنتجات أو حسابك.</p>
        <a className="flex h-14 items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground" href={`mailto:${APP_CONFIG.supportEmail}`}>راسلنا على الإيميل</a>
        <a className="flex h-14 items-center justify-center rounded-2xl border border-border bg-card font-bold" href={`${APP_CONFIG.website}/contact`} target="_blank" rel="noreferrer">صفحة التواصل على aho-eg.com</a>
        <p className="text-sm text-muted-foreground">نخدم المنصورة وطلخا وميت غمر والسنبلاوين وكل مراكز الدقهلية.</p>
      </article>
    </div>
  );
}
