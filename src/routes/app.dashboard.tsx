import { FeatureGate } from "@/components/FeatureGate";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ShoppingBag, Clock, Wallet, Package, PauseCircle, PlayCircle, Megaphone, Star, ChefHat, TicketPercent, BarChart3, QrCode } from "lucide-react";
import { dailyReport, type ReportOrder } from "@/lib/merchant-pro";
import { minutesLeft, pauseStore, PAUSE_OPTIONS, resumeStore, type Announcement } from "@/lib/merchant-extras";
import { Button } from "@/components/ui/button";
import { StoreScreen } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, STATUS_AR, type Order, type Product, type StoreProfile } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { PROMOS } from "@/lib/promo-images";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "لوحة التحكم — أهو للتجار" }, { name: "description", content: "ملخص طلبات ومبيعات محلك." }, { property: "og:title", content: "لوحة التحكم — أهو للتجار" }, { property: "og:description", content: "ملخص طلبات ومبيعات محلك." }] }),
  component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  const { t } = useI18n();
  const o = useStoreData<Order[]>("/store/orders");
  const p = useStoreData<Product[]>("/store/products");
  const prof = useStoreData<StoreProfile>("/store/profile");
  const ann = useStoreData<Announcement[]>("/store/announcements");
  const [busy, setBusy] = useState(false);
  const left = minutesLeft(prof.data?.pausedUntil);
  const act = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast.success(ok); await prof.reload(); } catch (e) { toast.error(tx((e as Error).message)); } finally { setBusy(false); } };
  const orders = o.data ?? [];
  const pending = orders.filter((x) => x.status === "pending").length;
  const sales = orders.filter((x) => x.status === "delivered").reduce((s, x) => s + x.total, 0);
  const stats = [
    { icon: ShoppingBag, label: tx("كل الطلبات"), value: orders.length.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
    { icon: Clock, label: tx("طلبات جديدة"), value: pending.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
    { icon: Wallet, label: tx("مبيعات اتسلّمت"), value: egp(sales) },
    { icon: Package, label: tx("المنتجات"), value: (p.data?.length ?? 0).toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
  ];
  return (
    <StoreScreen title={t("dashboard")} loading={o.loading || p.loading} hasData={o.data !== null && p.data !== null} error={o.error || p.error} onReload={() => { void o.reload(); void p.reload(); }}>
      {(() => { const r = dailyReport((o.data ?? []) as ReportOrder[]); return (
        <Link to="/app/reports" className="mb-4 flex items-center gap-3 rounded-2xl bg-brand p-4 text-brand-foreground shadow-brand">
          <BarChart3 className="size-8 text-brand-accent" />
          <div className="flex-1"><p className="text-sm opacity-80">{tx("ملخص النهارده")}</p><p className="font-extrabold">{egp(r.sales)} · {r.orders.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("طلب")}{r.top[0] ? ` · الأكتر: ${r.top[0].name}` : ""}</p></div>
        </Link>); })()}
      <section className={`mb-4 rounded-2xl p-4 ${left ? "bg-destructive/10" : "border border-border bg-card"}`}>
        {left ? <div className="flex items-center gap-3"><PauseCircle className="size-8 text-destructive" /><div className="flex-1"><p className="font-bold">{tx("المحل واقف مؤقتًا")}</p><p className="text-sm text-muted-foreground">{tx("هيرجع يستقبل طلبات بعد")} {left.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("دقيقة")}</p></div><Button disabled={busy} onClick={() => act(resumeStore, tx("المحل رجع يستقبل طلبات."))}><PlayCircle /> {tx("شغّل")}</Button></div>
        : <><p className="mb-2 flex items-center gap-2 font-bold"><PauseCircle className="size-5 text-primary" /> {tx("زحمة؟ وقّف استقبال الطلبات مؤقتًا")}</p>
          <div className="grid grid-cols-3 gap-2">{PAUSE_OPTIONS.map((m) => <Button key={m} variant="outline" disabled={busy} className="h-11 font-bold" onClick={() => act(() => pauseStore(m), `المحل اتوقف ${m.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} دقيقة.`)}>{m === 60 ? tx("ساعة") : `${m.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} د`}</Button>)}</div></>}
      </section>
      {(ann.data ?? []).slice(0, 2).map((a) => <div key={a._id} className="mb-3 flex gap-3 rounded-2xl border-s-4 border-brand-accent bg-accent/40 p-3"><Megaphone className="size-5 shrink-0 text-primary" /><div><p className="font-bold">{a.title}</p><p className="text-sm">{a.body}</p></div></div>)}
      <div className="mb-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {PROMOS.map((p) => (
          <img key={p.src} src={p.src} alt={p.alt} loading="lazy" className="h-40 w-auto shrink-0 snap-center rounded-2xl border border-border bg-card object-contain shadow-sm" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <s.icon className="size-6 text-primary" />
            <p className="mt-2 text-xl font-extrabold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <FeatureGate path="/store/wallet"><Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/wallet"><Wallet /> {tx("المحفظة")}</Link></Button></FeatureGate>
        <FeatureGate path="/store/reviews"><Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/reviews"><Star /> {tx("التقييمات")}</Link></Button></FeatureGate>
        <Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/kitchen"><ChefHat /> {tx("المطبخ")}</Link></Button>
        <FeatureGate path="/store/coupons"><Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/promos"><TicketPercent /> {tx("العروض")}</Link></Button></FeatureGate>
        <Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/reports"><BarChart3 /> {tx("التقارير")}</Link></Button>
        <Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/share"><QrCode /> {tx("شارك محلك")}</Link></Button>
      </div>
      <h2 className="mb-2 mt-6 font-bold">{tx("آخر الطلبات")}</h2>
      <div className="space-y-2">
        {orders.slice(0, 5).map((x) => (
          <Link key={x._id} to="/app/orders" search={{ order: x._id }} className="flex items-center justify-between rounded-2xl border border-border bg-card p-3">
            <span className="font-semibold" dir="ltr">{x.orderNumber}</span>
            <span className="text-sm text-muted-foreground">{tx(STATUS_AR[x.status] ?? x.status)}</span>
            <span className="font-bold">{egp(x.total)}</span>
          </Link>
        ))}
      </div>
    </StoreScreen>
  );
}
