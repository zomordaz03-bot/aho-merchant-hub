import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useStoreData } from "@/hooks/use-store-data";
import { COMPLAINT_STATUS_AR, updateComplaint, type Complaint } from "@/lib/merchant-pro";

export const Route = createFileRoute("/app/complaints")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الشكاوى والمرتجعات — AHO Partner" }, { name: "description", content: "متابعة شكاوى العملاء والمرتجعات لحد ما تتحل." }, { property: "og:title", content: "الشكاوى والمرتجعات — AHO Partner" }, { property: "og:description", content: "متابعة شكاوى العملاء والمرتجعات لحد ما تتحل." }] }),
  component: Page,
});
const TONE = { open: "bg-destructive/10 text-destructive", in_progress: "bg-accent text-accent-foreground", resolved: "bg-primary/10 text-primary" };
function Page() {
  const { tx, lang, te } = useI18n();
  const { data, loading, error, reload } = useStoreData<Complaint[]>("/store/complaints");
  const [reply, setReply] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const set = async (c: Complaint, status: Complaint["status"]) => {
    setBusy(c._id);
    try { await updateComplaint(c._id, { status, ...(reply[c._id]?.trim() ? { reply: reply[c._id]!.trim() } : {}) }); toast.success(status === "resolved" ? tx("الشكوى اتقفلت.") : tx("اتحدّثت.")); await reload(); }
    catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(""); }
  };
  return (
    <StoreScreen back title={tx("الشكاوى والمرتجعات")} loading={loading} hasData={data !== null} error={error} onReload={reload}>
      {!data?.length ? <Empty text={tx("مفيش شكاوى. شغل عالي 👏")} /> : <div className="space-y-3">{data.map((c) => (
        <article key={c._id} className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-1 flex items-center justify-between gap-2"><span className="font-bold">{c.type === "return" ? tx("مرتجع") : tx("شكوى")}{c.orderNumber ? ` · ${tx("طلب")} ${c.orderNumber}` : ""}</span><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TONE[c.status]}`}>{tx(COMPLAINT_STATUS_AR[c.status])}</span></div>
          <p className="text-sm">{c.text}</p>
          <p className="mt-1 text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</p>
          {c.reply && <p className="mt-2 rounded-lg bg-muted p-2 text-sm">{tx("ردك:")}{c.reply}</p>}
          {c.status !== "resolved" && <>
            <Textarea className="mt-3" placeholder={tx("اكتب ردك أو الحل للعميل")} value={reply[c._id] ?? ""} onChange={(e) => setReply({ ...reply, [c._id]: e.target.value })} aria-label={tx("الرد")} />
            <div className="mt-2 grid grid-cols-2 gap-2">
              {c.status === "open" && <Button variant="outline" disabled={busy === c._id} onClick={() => set(c, "in_progress")}>{tx("بشتغل عليها")}</Button>}
              <Button disabled={busy === c._id} className={c.status === "open" ? "" : "col-span-2"} onClick={() => set(c, "resolved")}>{tx("اتحلت")}</Button>
            </div>
          </>}
        </article>))}</div>}
    </StoreScreen>
  );
}
