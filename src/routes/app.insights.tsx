import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Sparkles, Square, TrendingUp, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, merchantAccessToken, SessionExpired, STATUS_AR, type Order } from "@/lib/api";
import { cairoDate, eligibleOrders, type AnalysisSelection } from "@/lib/sales-analysis";
import { APP_CONFIG } from "@/config/app";
import { isNative } from "@/lib/native";

export const Route = createFileRoute("/app/insights")({
  head: () => ({ meta: [
    { title: "تحليل المبيعات — أهو للتجار" }, { name: "description", content: "اتجاهات طلبات محلك وتوصيات عملية لتحسين المبيعات." },
    { property: "og:title", content: "تحليل المبيعات — أهو للتجار" }, { property: "og:description", content: "حلّل طلبات محلك خلال الفترة التي تختارها." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Insights,
});
const fieldLabels = { sales: "المبيعات", products: "الأصناف", timing: "أوقات الطلبات", statuses: "حالات الطلبات" };
function Insights() {
  const navigate = useNavigate();
  const { data, loading, error: loadError, reload } = useStoreData<Order[]>("/store/orders");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<AnalysisSelection["status"]>("all");
  const [fields, setFields] = useState<AnalysisSelection["fields"]>(["sales", "products", "timing", "statuses"]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [error, setError] = useState("");
  const [resultLabel, setResultLabel] = useState("");
  const [completed, setCompleted] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    const end = new Date(); const start = new Date(end); start.setDate(start.getDate() - 29);
    setFrom(cairoDate(start.toISOString())); setTo(cairoDate(end.toISOString()));
    return () => abort.current?.abort();
  }, []);
  const rows = useMemo(() => from && to ? eligibleOrders(data ?? [], { from, to, status }) : [], [data, from, to, status]);
  const chosen = rows.filter((o) => !excluded.includes(o._id));
  const resetSelection = () => { setExcluded([]); setConsent(false); };
  const analyze = async () => {
    setBusy(true); setError(""); setText(""); setReasoning(""); setCompleted(false);
    setResultLabel(`${from} ← ${to} · ${chosen.length.toLocaleString("ar-EG")} طلب`);
    const controller = new AbortController(); abort.current = controller;
    try {
      const token = await merchantAccessToken();
      if (controller.signal.aborted) return;
      const response = await fetch(`${isNative() ? APP_CONFIG.appServiceOrigin : ""}/api/public/sales-analysis`, {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ from, to, status, fields, orderIds: chosen.map((o) => o._id) }),
      });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message ?? "تعذر إكمال التحليل."); }
      if (!response.body) throw new Error("خدمة التحليل لم ترجع نتيجة.");
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ""; let done = false;
      while (true) {
        const chunk = await reader.read(); buffer += decoder.decode(chunk.value, { stream: !chunk.done });
        const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === "text") setText((v) => v + event.text);
          if (event.type === "reasoning") setReasoning((v) => v + event.text);
          if (event.type === "error") throw new Error(event.message);
          if (event.type === "done") done = true;
        }
        if (chunk.done) break;
      }
      if (!done) throw new Error("التحليل غير مكتمل. جرّب طلب جديد.");
      setCompleted(true);
    } catch (e) {
      if (e instanceof SessionExpired) { void navigate({ to: "/login", replace: true }); }
      else setError(controller.signal.aborted ? "تم إيقاف التحليل؛ النتيجة الموجودة غير مكتملة." : (e as Error).message);
    } finally { setBusy(false); abort.current = null; }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([`أهو للتجار — تحليل المبيعات\n${resultLabel}\n\n${text}`], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "aho-sales-analysis.txt"; link.click(); URL.revokeObjectURL(url);
  };
  return <div className="flex h-full flex-col" dir="rtl">
    <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-3 py-2 text-brand-foreground shadow-brand">
      <Button variant="ghost" size="icon" asChild aria-label="رجوع للرئيسية" className="text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"><Link to="/app/dashboard"><ArrowRight /></Link></Button>
      <h1 className="flex-1 text-lg font-bold">تحليل المبيعات</h1><TrendingUp className="size-6 text-brand-accent" />
    </header>
    <div className="flex-1 overflow-y-auto p-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="space-y-4 border-b border-border pb-6">
          <div className="flex items-center gap-2"><Sparkles className="size-5 text-brand-accent" /><h2 className="font-bold">تقرير محلك</h2><span className="text-xs text-muted-foreground">Lovable AI</span></div>
          <fieldset disabled={busy} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0 space-y-2 text-sm font-semibold">من<Input aria-label="من تاريخ" type="date" value={from} onChange={(e) => { setFrom(e.target.value); resetSelection(); }} className="mt-2 w-full min-w-0" /></label>
              <label className="min-w-0 space-y-2 text-sm font-semibold">إلى<Input aria-label="إلى تاريخ" type="date" min={from} value={to} onChange={(e) => { setTo(e.target.value); resetSelection(); }} className="mt-2 w-full min-w-0" /></label>
            </div>
            <label className="block space-y-2 text-sm font-semibold">حالة الطلبات<select aria-label="حالة الطلبات" value={status} onChange={(e) => { setStatus(e.target.value as AnalysisSelection["status"]); resetSelection(); }} className="block h-11 w-full rounded-md border border-input bg-background px-3"><option value="all">كل الحالات</option><option value="delivered">اتسلّمت</option><option value="cancelled">ملغية</option></select></label>
            <div className="grid grid-cols-2 gap-3">{Object.entries(fieldLabels).map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><Checkbox checked={fields.includes(key as AnalysisSelection["fields"][number])} onCheckedChange={(v) => { setFields((previous) => v ? [...previous, key as AnalysisSelection["fields"][number]] : previous.filter((f) => f !== key)); setConsent(false); }} />{label}</label>)}</div>
          </fieldset>
        </section>
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">الطلبات المحددة ({chosen.length.toLocaleString("ar-EG")})</h2><Button disabled={busy || !rows.length} variant="ghost" size="sm" onClick={() => setExcluded(chosen.length === rows.length ? rows.map((o) => o._id) : [])}>{chosen.length === rows.length ? "إلغاء تحديد الكل" : "تحديد الكل"}</Button></div>
          {loadError ? <div role="alert"><p className="text-destructive">{loadError}</p><Button onClick={reload} variant="outline">حاول تاني</Button></div> : loading ? <p role="status" className="text-muted-foreground">جاري تحميل الطلبات…</p> : !rows.length ? <p className="text-muted-foreground">مفيش طلبات في الفترة دي.</p> : <div className="max-h-64 divide-y divide-border overflow-y-auto border-y border-border">{rows.map((o) => <label key={o._id} className="flex min-h-14 items-center gap-3 py-3"><Checkbox disabled={busy} checked={!excluded.includes(o._id)} onCheckedChange={(v) => setExcluded((old) => v ? old.filter((id) => id !== o._id) : [...old, o._id])} aria-label={`اختيار الطلب ${o.orderNumber}`} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold" dir="ltr">{o.orderNumber}</span><span className="text-xs text-muted-foreground">{cairoDate(o.createdAt)} · {STATUS_AR[o.status] ?? o.status}</span></span><span className="shrink-0 text-sm font-bold">{egp(o.total)}</span></label>)}</div>}
        </section>
        <div className="space-y-3">
          <label className="flex items-start gap-3 text-sm leading-6"><Checkbox disabled={busy} checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-1" /><span>أوافق على إرسال ملخص البيانات المحددة إلى Lovable AI، بدون أسماء العملاء أو أرقامهم أو عناوينهم. تكلفة التحليل تُخصم من رصيد مساحة العمل.</span></label>
          <Button disabled={busy || loading || !!loadError || !consent || !chosen.length || !fields.length || !from || !to || from > to} className="h-12 w-full font-bold" onClick={analyze}><Sparkles />حلّل المبيعات</Button>
          {busy && <div className="flex items-center justify-between"><p role="status" className="text-sm text-muted-foreground">{text ? "جاري كتابة التقرير…" : "جاري تحليل الطلبات…"}</p><Button variant="outline" onClick={() => abort.current?.abort()}><Square />إيقاف</Button></div>}
          {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        </div>
        {reasoning && <details className="text-sm text-muted-foreground"><summary>ملخص التفكير</summary><p className="mt-2 whitespace-pre-wrap leading-7">{reasoning}</p></details>}
        {text && <section className="space-y-3 border-t border-border pt-5"><div className="flex items-center justify-between"><h2 className="font-bold">{completed ? "تقرير المبيعات" : "التقرير الجاري"}</h2><Button variant="ghost" size="icon" disabled={!completed} onClick={download} aria-label="تنزيل التقرير" title="تنزيل التقرير"><Download /></Button></div><p className="text-xs text-muted-foreground" dir="ltr">{resultLabel}</p><article className="whitespace-pre-wrap break-words text-sm leading-8">{text}</article></section>}
      </div>
    </div>
  </div>;
}