import { createFileRoute, Link } from "@tanstack/react-router";
import { Home, FolderOpen } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { ContractSignaturePreview } from "@/components/ContractSignaturePreview";
import { contractSections, emptyContract } from "@/lib/merchant-contract";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/contract")({
  head: () => ({ meta: [
    { title: "مراجعة وتوقيع عقد التعاون — أهو للتجار" },
    { name: "description", content: "مراجعة بنود عقد التعاون ومعاينة التوقيع على الشاشة قبل اعتماد الخدمة." },
    { property: "og:title", content: "مراجعة وتوقيع عقد التعاون — أهو للتجار" },
    { property: "og:description", content: "بنود تعاون المتجر ومساحة معاينة التوقيع دون إرسال أو اعتماد عقد." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Page,
});
function Page() {
  const { tx } = useI18n();
  return <div className="flex h-full flex-col">
    <PageHeader title={tx("مراجعة عقد التعاون")} back />
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mx-auto max-w-3xl space-y-6 pb-6">
        <header className="space-y-3 border-b-4 border-brand-accent pb-5"><h1 className="text-xl font-extrabold">{tx("عقد تعاون متجر مع أهو")}</h1><p className="text-sm font-semibold text-destructive">{tx("مسودة غير موقّعة")}</p><p className="text-sm leading-7 text-muted-foreground">{tx("هذه بنود النموذج للمراجعة، وليست عقدًا صادرًا لحسابك. البيانات التجارية لم تعتمد بعد.")}</p></header>
        <article className="space-y-6" lang="ar" dir="rtl">{contractSections(emptyContract()).map(({ title, text }) => <section key={title}><h2 className="mb-2 font-bold">{title}</h2><p className="whitespace-pre-line break-words text-sm leading-8">{text}</p></section>)}</article>
        <ContractSignaturePreview />
        <div className="flex flex-wrap gap-3"><Button asChild><Link to="/app/dashboard" replace><Home />{tx("الرجوع للرئيسية")}</Link></Button><Button asChild variant="outline"><Link to="/app/files"><FolderOpen />{tx("ملفات التاجر")}</Link></Button></div>
      </div>
    </div>
  </div>;
}