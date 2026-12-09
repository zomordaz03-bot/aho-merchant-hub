import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useStoreData } from "@/hooks/use-store-data";
import { replyReview, type Review } from "@/lib/merchant-extras";

export const Route = createFileRoute("/app/reviews")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "التقييمات — AHO Partner" }, { name: "description", content: "آراء العملاء والرد عليها." }, { property: "og:title", content: "التقييمات — AHO Partner" }, { property: "og:description", content: "آراء العملاء والرد عليها." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const r = useStoreData<Review[]>("/store/reviews");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const list = r.data ?? [];
  const avg = list.length ? list.reduce((s, x) => s + x.rating, 0) / list.length : 0;
  const send = async (id: string) => { try { await replyReview(id, draft[id] ?? ""); toast.success(tx("الرد اتبعت.")); await r.reload(); } catch (e) { toast.error(te((e as Error).message)); } };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("تقييمات العملاء")} back />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {r.error ? <div className="space-y-3 py-10 text-center"><p role="alert" className="font-semibold">{te(r.error)}</p><Button onClick={() => r.reload()}>{tx("حاول تاني")}</Button></div>
        : !r.data ? <Skeleton className="h-28 w-full rounded-2xl" /> : <>
          <section className="flex items-center gap-3 rounded-2xl bg-brand p-4 text-brand-foreground"><Star className="size-8 fill-current text-brand-accent" /><div><p className="text-2xl font-extrabold">{avg.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1 })}</p><p className="text-sm">{tx("من")}{list.length.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("تقييم")}</p></div></section>
          {list.map((x) => (
            <article key={x._id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between"><b>{x.customerName ?? tx("عميل")}</b><span className="flex" aria-label={`${x.rating} ${tx("من 5")}`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= x.rating ? "fill-current text-brand-accent" : "text-muted-foreground"}`} />)}</span></div>
              {x.comment && <p className="mt-2">{x.comment}</p>}
              {x.reply ? <p className="mt-2 rounded-xl bg-accent/40 p-2 text-sm">{tx("ردّك:")}{x.reply}</p> : <div className="mt-3 space-y-2">
                <Textarea rows={2} placeholder={tx("اكتب ردّك للعميل")} value={draft[x._id] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [x._id]: e.target.value }))} />
                <Button className="w-full" onClick={() => send(x._id)}>{tx("إرسال الرد")}</Button></div>}
            </article>))}
        </>}
      </div>
    </div>
  );
}
