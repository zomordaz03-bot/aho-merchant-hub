import { createFileRoute, Link } from "@tanstack/react-router";
import { Home } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { ContractUploadPanel } from "@/components/ContractUploadPanel";
import { ContractRecords } from "@/components/ContractRecords";
import { contractSections, emptyContract } from "@/lib/merchant-contract";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/contract")({
  head: () => ({ meta: [
    { title: "مراجعة وتوقيع عقد التعاون — AHO Partner" },
    { name: "description", content: "تحميل عقد التعاون وطباعته واستكماله ورفع النسخة الموقعة لمراجعة إدارة أهو." },
    { property: "og:title", content: "مراجعة وتوقيع عقد التعاون — AHO Partner" },
    { property: "og:description", content: "مراجعة بنود التعاون ورفع نسخة العقد الموقعة ومتابعة اعتمادها من إدارة أهو." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  return <div className="flex h-full flex-col">
    <PageHeader title={tx("عقد التعاون")} back />
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mx-auto max-w-3xl space-y-6 pb-6">
        <header className="space-y-3 border-b-4 border-brand-accent pb-5"><h1 className="text-xl font-extrabold">{tx("عقد تعاون متجر مع أهو")}</h1><p className="text-sm leading-7 text-muted-foreground">{tx("اقرأ البنود، وبعدين حمّل العقد واطبعه واملاه ووقّعه وارفعه تاني من تحت.")}</p></header>
        <article className="space-y-6" lang={lang} dir={lang === "en" ? "ltr" : "rtl"}>{contractSections(emptyContract(), lang).map(({ title, text }) => <section key={title}><h2 className="mb-2 font-bold">{title}</h2><p className="whitespace-pre-line break-words text-sm leading-8">{text}</p></section>)}</article>
        {lang === "en" && <p className="text-sm text-muted-foreground">{tx("ترجمة للمراجعة فقط؛ ملف العقد الأصلي هو المرجع المعتمد.")}</p>}
        <ContractUploadPanel showUploads={false} />
        <ContractRecords />
        <div className="flex flex-wrap gap-3"><Button asChild><Link to="/app/dashboard" replace><Home />{tx("الرجوع للرئيسية")}</Link></Button></div>
      </div>
    </div>
  </div>;
}