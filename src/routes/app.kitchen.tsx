import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useStoreData } from "@/hooks/use-store-data";
import { markReady, type Order } from "@/lib/api";
import { acceptWithPrep } from "@/lib/merchant-extras";

export const Route = createFileRoute("/app/kitchen")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "شاشة المطبخ — أهو للتجار" }, { name: "description", content: "الطلبات في أعمدة: جديد، بيتجهز، جاهز." }, { property: "og:title", content: "شاشة المطبخ — أهو للتجار" }, { property: "og:description", content: "الطلبات في أعمدة: جديد، بيتجهز، جاهز." }] }),
  component: Page,
});
const COLS = [
  { title: "جديد", match: ["pending"], tone: "border-brand-accent" },
  { title: "بيتجهز", match: ["accepted", "confirmed", "preparing"], tone: "border-primary" },
  { title: "جاهز", match: ["ready", "arriving_pickup"], tone: "border-chart-3" },
];
function Page() {
  const { data, reload } = useStoreData<Order[]>("/store/orders");
  const [busy, setBusy] = useState("");
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => { tick((n) => n + 1); void reload(); }, 15000); return () => clearInterval(t); }, [reload]);
  const act = async (id: string, f: () => Promise<unknown>) => { setBusy(id); try { await f(); await reload(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(""); } };
  const age = (d: string) => Math.max(0, Math.round((Date.now() - Date.parse(d)) / 60000));
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="شاشة المطبخ" back />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 md:grid-cols-3">
        {COLS.map((c) => { const list = (data ?? []).filter((o) => c.match.includes(o.status)); return (
          <section key={c.title} className={`flex flex-col rounded-2xl border-t-4 bg-muted/50 p-2 ${c.tone}`}>
            <h2 className="flex justify-between px-1 pb-2 font-extrabold"><span>{c.title}</span><span className="rounded-full bg-card px-2 text-sm">{list.length.toLocaleString("ar-EG")}</span></h2>
            <div className="space-y-2">{!list.length ? <p className="py-6 text-center text-sm text-muted-foreground">مفيش</p> : list.map((o) => (
              <article key={o._id} className="rounded-xl bg-card p-3 shadow-sm">
                <div className="flex justify-between"><Link to="/app/order/$id" params={{ id: o._id }} className="font-extrabold text-primary">#{o.orderNumber}</Link><span className={`text-sm font-bold ${age(o.createdAt) > 20 ? "text-destructive" : "text-muted-foreground"}`}>{age(o.createdAt).toLocaleString("ar-EG")} د</span></div>
                <ul className="my-2 text-sm">{o.items?.map((i, n) => <li key={n}><b>{i.quantity.toLocaleString("ar-EG")}×</b> {i.name}</li>)}</ul>
                {c.title === "جديد" && <Button disabled={busy === o._id} className="h-10 w-full font-bold" onClick={() => act(o._id, () => acceptWithPrep(o._id, 20))}>ابدأ التجهيز</Button>}
                {c.title === "بيتجهز" && <Button disabled={busy === o._id} variant="secondary" className="h-10 w-full font-bold" onClick={() => act(o._id, () => markReady(o._id))}>جاهز</Button>}
              </article>))}</div>
          </section>); })}
      </div>
    </div>
  );
}
