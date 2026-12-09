import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { DAYS_AR, isOpenAt, type Schedule } from "@/lib/merchant-pro";
import { readScheduleState, saveScheduleConfirmed } from "@/lib/schedule-state";

export const Route = createFileRoute("/app/hours")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "مواعيد الشغل — AHO Partner" }, { name: "description", content: "مواعيد فتح وقفل المحل والإجازات." }, { property: "og:title", content: "مواعيد الشغل — AHO Partner" }, { property: "og:description", content: "مواعيد فتح وقفل المحل والإجازات." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const [s, setS] = useState<Schedule | null>(null);
  const [isDraft, setIsDraft] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [holiday, setHoliday] = useState("");
  const load = () => { setNote(""); void readScheduleState().then(({ schedule, isDraft }) => { setS(schedule); setIsDraft(isDraft); }).catch((e) => setNote((e as Error).message)); };
  useEffect(load, []);
  if (note && !s) return <div className="flex h-full flex-col"><PageHeader title={tx("مواعيد الشغل")} back /><div role="alert" className="space-y-4 p-6 text-center"><p>{te(note)}</p><Button onClick={load}>{tx("إعادة المحاولة")}</Button></div></div>;
  if (!s) return <div className="flex h-full flex-col"><PageHeader title={tx("مواعيد الشغل")} back /><div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div></div>;
  const setDay = (day: number, p: Partial<Schedule["days"][number]>) => setS({ ...s, days: s.days.map((d) => (d.day === day ? { ...d, ...p } : d)) });
  const open = isOpenAt(s);
  const save = async () => { if (busy) return; setBusy(true); try { await saveScheduleConfirmed(s); setIsDraft(false); toast.success(tx("المواعيد اتحفظت.")); } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); } };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("مواعيد الشغل")} back />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-8">
        {note && <p className="rounded-xl bg-accent/50 p-3 text-sm">{te(note)}</p>}
        {isDraft && <p role="status" className="text-sm text-muted-foreground">{tx("مسودة مواعيد — غير محفوظة")}</p>}
        <section className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex-1"><p className="font-bold">{tx("فتح وقفل أوتوماتيك")}</p><p className="text-sm text-muted-foreground">{tx("حسب المواعيد دي — دلوقتي المفروض المحل")}{" "}<b className={open ? "text-primary" : "text-destructive"}>{open ? tx("مفتوح") : tx("مقفول")}</b></p></div>
          <Switch checked={s.auto} onCheckedChange={(v) => setS({ ...s, auto: v })} aria-label={tx("فتح وقفل أوتوماتيك")} />
        </section>
        <section className="divide-y divide-border rounded-2xl border border-border bg-card">
          {s.days.map((d) => (
            <div key={d.day} className="flex flex-wrap items-center gap-2 p-3">
              <span className="w-24 shrink-0 font-bold">{tx(DAYS_AR[d.day] ?? "")}</span>
              {d.closed ? <span className="flex-1 text-sm text-destructive">{tx("إجازة")}</span> : <div className="flex flex-1 items-center gap-1" dir="ltr">
                <Input type="time" value={d.open} onChange={(e) => setDay(d.day, { open: e.target.value })} className="h-10" aria-label={`${tx("فتح")} ${tx(DAYS_AR[d.day] ?? "")}`} />
                <span>–</span>
                <Input type="time" value={d.close} onChange={(e) => setDay(d.day, { close: e.target.value })} className="h-10" aria-label={`${tx("قفل")} ${tx(DAYS_AR[d.day] ?? "")}`} />
              </div>}
              <Switch checked={!d.closed} onCheckedChange={(v) => setDay(d.day, { closed: !v })} aria-label={`${tx("شغال يوم")} ${tx(DAYS_AR[d.day] ?? "")}`} />
            </div>))}
        </section>
        <section className="rounded-2xl border border-border bg-card p-4">
          <p className="mb-2 font-bold">{tx("إجازات ومناسبات")}</p>
          <div className="flex gap-2"><Input type="date" value={holiday} onChange={(e) => setHoliday(e.target.value)} className="h-11" aria-label={tx("تاريخ الإجازة")} />
            <Button className="h-11" disabled={!holiday} onClick={() => { if (!s.holidays.includes(holiday)) setS({ ...s, holidays: [...s.holidays, holiday].sort() }); setHoliday(""); }}><Plus /> {tx("ضيف")}</Button></div>
          <div className="mt-3 flex flex-wrap gap-2">{s.holidays.map((h) => <span key={h} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">{new Date(h).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { day: "numeric", month: "long" })}<button aria-label={tx("شيل الإجازة")} onClick={() => setS({ ...s, holidays: s.holidays.filter((x) => x !== h) })}><X className="size-4" /></button></span>)}</div>
        </section>
        <Button disabled={busy} aria-busy={busy} className="h-12 w-full font-bold" onClick={save}>{tx(busy ? "جاري تأكيد الحفظ…" : "احفظ المواعيد")}</Button>
      </div>
    </div>
  );
}
