import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "سياسة الخصوصية — أهو للتجار" }, { name: "description", content: "سياسة الخصوصية لتطبيق أهو للتجار." }, { property: "og:title", content: "سياسة الخصوصية — أهو للتجار" }, { property: "og:description", content: "سياسة الخصوصية لتطبيق أهو للتجار." }] }),
  component: Page,
});

function Page() {
  return (
    <div className="flex min-h-dvh flex-col bg-background" dir="rtl">
      <PageHeader title="سياسة الخصوصية" back />
      <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
        <p className="text-sm text-muted-foreground">آخر تحديث: نوفمبر 2026</p>
        <p>تطبيق «أهو للتجار» مقدَّم من منصة أهو (aho-eg.com) لأصحاب المحلات في المنصورة ومراكز الدقهلية لإدارة طلباتهم ومنتجاتهم.</p>
        <h2>البيانات التي نجمعها</h2>
        <p>رقم الموبايل وبيانات حساب المحل، المنتجات والأسعار والصور التي تضيفها، بيانات الطلبات، ورمز الجهاز الخاص بالإشعارات.</p>
        <h2>استخدام البيانات</h2>
        <p>نستخدم البيانات فقط لتشغيل خدمة استقبال الطلبات وإدارة المحل وإرسال إشعارات الطلبات الجديدة. لا نبيع بياناتك ولا نشاركها لأغراض إعلانية.</p>
        <h2>الأذونات</h2>
        <p>الكاميرا: لمسح باركود المنتجات وتصويرها عند طلبك فقط. الإشعارات: لتنبيهك بالطلبات الجديدة. البصمة/Face ID: لقفل التطبيق اختياريًا، وتتم على جهازك ولا نستلمها.</p>
        <h2>حذف الحساب</h2>
        <p>يمكنك طلب حذف حسابك من الإعدادات ← حذف الحساب، وسيتم حذف بياناتك خلال 7 أيام، عدا ما يلزم القانون الاحتفاظ به.</p>
        <h2>التواصل</h2>
        <p>لأي استفسار: <a className="font-bold text-primary" href={`mailto:${APP_CONFIG.supportEmail}`}>{APP_CONFIG.supportEmail}</a></p>
      </article>
    </div>
  );
}
