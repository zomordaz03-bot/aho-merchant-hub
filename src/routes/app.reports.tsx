import { formatMoney } from "@/lib/interface-language";
import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FileSpreadsheet, FileText } from "lucide-react";
import { StoreScreen } from "@/components/StoreScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoreData } from "@/hooks/use-store-data";
import { egp } from "@/lib/api";
import { dailyReport, exportFile, ordersCsv, type ReportOrder } from "@/lib/merchant-pro";
import { printTicket } from "@/lib/merchant-extras";

export const Route = createFileRoute("/app/reports")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "التقارير — AHO Partner" }, { name: "description", content: "تقرير يومي وتحميل المبيعات والطلبات المرفوضة." }, { property: "og:title", content: "التقارير — AHO Partner" }, { property: "og:description", content: "تقرير يومي وتحميل المبيعات والطلبات المرفوضة." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const money = (value: number) => formatMoney(value, lang);
  const { data, loading, error, reload } = useStoreData<ReportOrder[]>("/store/orders");
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10));
  const r = useMemo(() => dailyReport(data ?? [], new Date(`${day}T12:00:00`)), [data, day]);
  const dayOrders = (data ?? []).filter((o) => o.createdAt.slice(0, 10) === day);
  const stats = [
    { label: tx("مبيعات اليوم"), value: money(r.sales) }, { label: tx("الطلبات"), value: r.orders.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
    { label: tx("اتسلّمت"), value: r.delivered.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") }, { label: tx("مرفوضة"), value: `${r.rejected.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} (${r.rejectRate.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}${lang === "en" ? "%" : "٪"})` },
    { label: tx("اتأخرت في التجهيز"), value: r.late.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
  ];
  const pdf = () => printTicket([`${tx("تقرير يوم")} ${new Date(day).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}`, "----------------", ...stats.map((s) => `${s.label}: ${s.value}`), "----------------", tx("الأكثر طلبًا:"), ...r.top.map((t) => `${t.qty} × ${t.name}`), "----------------", tx("أسباب الرفض:"), ...r.reasons.map((x) => `${tx(x.reason)}: ${x.count}`)].join("\n"), lang).catch((e) => toast.error(te((e as Error).message)));
  return (
    <StoreScreen back title={tx("التقارير")} loading={loading} error={error} onReload={reload}>
      <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="mb-4 h-11" aria-label={tx("اليوم")} />
      <div className="grid grid-cols-2 gap-3">{stats.map((s, i) => <div key={s.label} className={`rounded-2xl border border-border bg-card p-4 ${i === 0 ? "col-span-2 bg-brand text-brand-foreground" : ""}`}><p className="text-sm opacity-80">{s.label}</p><p className="text-2xl font-extrabold">{s.value}</p></div>)}</div>
      <section className="mt-4 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-2 font-bold">{tx("الأكثر طلبًا")}</h2>
        {!r.top.length ? <p className="text-sm text-muted-foreground">{tx("مفيش طلبات اتسلّمت في اليوم ده.")}</p> : r.top.map((t) => { const max = r.top[0]?.qty ?? 1; return (
          <div key={t.name} className="mb-2"><div className="flex justify-between text-sm"><span>{t.name}</span><b>{t.qty.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</b></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-brand-accent" style={{ width: `${(t.qty / max) * 100}%` }} /></div></div>); })}
      </section>
      <section className="mt-4 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-2 font-bold">{tx("أسباب الرفض")}</h2>
        {!r.reasons.length ? <p className="text-sm text-muted-foreground">{tx("مفيش طلبات مرفوضة 👏")}</p> : r.reasons.map((x) => <p key={x.reason} className="flex justify-between text-sm"><span>{tx(x.reason)}</span><b>{x.count.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</b></p>)}
      </section>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-12 font-bold" onClick={() => exportFile(`aho-orders-${day}.csv`, ordersCsv(dayOrders, lang), "text/csv;charset=utf-8").catch((e) => toast.error(te((e as Error).message)))}><FileSpreadsheet /> Excel</Button>
        <Button variant="outline" className="h-12 font-bold" onClick={pdf}><FileText /> {tx("PDF / طباعة")}</Button>
      </div>
    </StoreScreen>
  );
}
