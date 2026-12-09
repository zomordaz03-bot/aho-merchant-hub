import { FileText, RefreshCw, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { storeApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useStoreData } from "@/hooks/use-store-data";
import { parseContractRecords, contractStatusLabel } from "@/lib/contract-records";
import { useI18n } from "@/lib/i18n";

export function ContractRecords() {
  const { tx, lang, te } = useI18n();
  const [page, setPage] = useState(1);
  const path = page === 1 ? "/store/contracts" : `/store/contracts?page=${page}`;
  const resource = useStoreData<unknown>(path);
  const hasMore = resource.data !== null && typeof resource.data === "object" && Reflect.get(resource.data, "hasMore") === true;
  const openFile = async (id: string) => {
    try {
      const fresh = parseContractRecords(await storeApi<unknown>(path)).find((record) => record.id === id);
      if (!fresh?.fileUrl) throw new Error("رابط الملف غير متاح حاليًا. حاول تاني.");
      window.open(fresh.fileUrl, "_blank", "noopener,noreferrer");
    } catch (problem) { toast.error(te(problem instanceof Error ? problem.message : "تعذر فتح الملف.")); }
  };
  let records: ReturnType<typeof parseContractRecords> | null = null;
  let error = resource.error;
  if (!error && resource.data !== null) {
    try { records = parseContractRecords(resource.data); }
    catch (problem) { error = problem instanceof Error ? problem.message : "رد ملفات العقود غير صالح. لم يتم تأكيد أي توقيع."; }
  }
  return <section className="space-y-6">
      <header className="space-y-2"><h2 className="text-xl font-bold">{tx("عقود التعاون")}</h2><p className="text-sm leading-7 text-muted-foreground">{tx("العقد المرفوع قيد المراجعة حتى تعتمده إدارة أهو.")}</p></header>
      {error ? <section className="space-y-4 border-s-4 border-brand-accent bg-muted p-4"><p role="alert" className="text-sm leading-7">{te(error)}</p><p className="text-sm leading-7 text-muted-foreground">{tx("تعذر التحقق من ملفات العقود. لا يعني هذا عدم وجود عقود أو اكتمال توقيعها.")}</p><Button variant="outline" onClick={() => resource.reload()}><RefreshCw />{tx("إعادة المحاولة")}</Button></section>
      : records ? records.length === 0 ? <p className="py-8 text-center text-muted-foreground">{tx("لم يصدر عقد لحسابك بعد")}</p> : <div className="divide-y divide-border">{records.map((record) => <article key={record.id} className="space-y-2 py-4"><h2 className="flex items-center gap-2 font-bold"><FileText className="size-5 text-primary" />{record.title}</h2><p className="text-sm font-semibold text-primary">{tx(contractStatusLabel(record.status))}</p><p className="break-words text-xs text-muted-foreground">{record.version}{record.updatedAt ? ` · ${new Date(record.updatedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}` : ""}</p>{record.rejectionReason && <p className="text-sm text-destructive" dir="auto">{record.rejectionReason}</p>}{record.fileUrl && <Button variant="outline" size="sm" onClick={() => void openFile(record.id)}><Download />{tx("فتح الملف")}</Button>}</article>)}</div>
      : <p role="status" className="py-8 text-center">{tx("جاري التحميل…")}</p>}
      {(page > 1 || hasMore) && <nav className="flex items-center justify-between gap-3"><Button variant="outline" size="icon" aria-label={tx("الصفحة السابقة")} disabled={page === 1 || resource.loading} onClick={() => setPage((value) => value - 1)}><ChevronRight /></Button><span>{page}</span><Button variant="outline" size="icon" aria-label={tx("الصفحة التالية")} disabled={!hasMore || resource.loading} onClick={() => setPage((value) => value + 1)}><ChevronLeft /></Button></nav>}
    </section>;
}
