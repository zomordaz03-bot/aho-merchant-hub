import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Home, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useStoreData } from "@/hooks/use-store-data";
import { parseContractRecords, contractStatusLabel } from "@/lib/contract-records";
import { useI18n } from "@/lib/i18n";
import { ContractUploadPanel } from "@/components/ContractUploadPanel";

export const Route = createFileRoute("/app/files")({
  head: () => ({ meta: [
    { title: "ملفات وعقود التاجر — أهو للتجار" }, { name: "description", content: "حالات عقود تعاون التاجر كما تتحقق من السيرفر." },
    { property: "og:title", content: "ملفات وعقود التاجر — أهو للتجار" }, { property: "og:description", content: "متابعة ملفات العقد وتوقيع الطرفين دون سجلات وهمية." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  const resource = useStoreData<unknown>("/store/contracts");
  let records: ReturnType<typeof parseContractRecords> | null = null;
  let error = resource.error;
  if (!error && resource.data !== null) {
    try { records = parseContractRecords(resource.data); }
    catch (problem) { error = problem instanceof Error ? problem.message : "رد ملفات العقود غير صالح. لم يتم تأكيد أي توقيع."; }
  }
  return <div className="flex h-full flex-col"><PageHeader title={tx("ملفات التاجر")} back />
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
      <header className="space-y-2"><h1 className="text-xl font-bold">{tx("عقود التعاون")}</h1><p className="text-sm leading-7 text-muted-foreground">{tx("لا يظهر عقد كمكتمل إلا بعد تأكيد توقيع الطرفين على السيرفر.")}</p></header>
      {error ? <section className="space-y-4 border-s-4 border-brand-accent bg-muted p-4"><p role="alert" className="text-sm leading-7">{tx(error)}</p><p className="text-sm leading-7 text-muted-foreground">{tx("تعذر التحقق من ملفات العقود. لا يعني هذا عدم وجود عقود أو اكتمال توقيعها.")}</p><Button variant="outline" onClick={() => resource.reload()}><RefreshCw />{tx("إعادة المحاولة")}</Button></section>
      : records ? records.length === 0 ? <p className="py-8 text-center text-muted-foreground">{tx("لم يصدر عقد لحسابك بعد")}</p> : <div className="divide-y divide-border">{records.map((record) => <article key={record.id} className="space-y-2 py-4"><h2 className="flex items-center gap-2 font-bold"><FileText className="size-5 text-primary" />{record.title}</h2><p className="text-sm font-semibold text-primary">{tx(contractStatusLabel(record.status))}</p><p className="break-words text-xs text-muted-foreground">{record.version} · {new Date(record.updatedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</p></article>)}</div>
      : <p role="status" className="py-8 text-center">{tx("جاري التحميل…")}</p>}
      <ContractUploadPanel showSteps={false} />
      <div className="flex flex-wrap gap-3"><Button asChild variant="outline"><Link to="/app/contract"><FileText />{tx("مراجعة عقد التعاون")}</Link></Button><Button asChild variant="ghost"><Link to="/app/dashboard" replace><Home />{tx("الرجوع للرئيسية")}</Link></Button></div>
    </div>
  </div>;
}