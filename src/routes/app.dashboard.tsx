import { formatMoney } from "@/lib/interface-language";
import { FeatureGate } from "@/components/FeatureGate";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { changeStoreAvailability, storeAccepting } from "@/lib/availability";
import { toast } from "sonner";
import { ShoppingBag, Clock, Wallet, Package, PauseCircle, PlayCircle, Megaphone, Star, ChefHat, TicketPercent, BarChart3, QrCode, Boxes } from "lucide-react";
import { dailyReport, type ReportOrder } from "@/lib/merchant-pro";
import { minutesLeft, pauseStore, PAUSE_OPTIONS, resumeStore, type Announcement } from "@/lib/merchant-extras";
import { Button } from "@/components/ui/button";
import { StoreScreen } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, STATUS_AR, type Order, type Product, type StoreProfile } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { PROMOS } from "@/lib/promo-images";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [...PROMOS.slice(0, 1).flatMap(({ src }) => [{ property: "og:image", content: src }, { name: "twitter:image", content: src }]), { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "لوحة التحكم — AHO Partner" }, { name: "description", content: "ملخص طلبات ومبيعات محلك." }, { property: "og:title", content: "لوحة التحكم — AHO Partner" }, { property: "og:description", content: "ملخص طلبات ومبيعات محلك." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const money = (value: number) => formatMoney(value, lang);
  const { t } = useI18n();
  const o = useStoreData<Order[]>("/store/orders");
  const p = useStoreData<Product[]>("/store/products");
  const prof = useStoreData<StoreProfile>("/store/profile");
  const ann = useStoreData<Announcement[]>("/store/announcements");
  const [refreshing, setRefreshing] = useState(false);
  const refreshLock = useRef(false);
  const refreshDashboard = async () => {
    if (refreshLock.current) return;
    refreshLock.current = true;
    setRefreshing(true);
    try {
      await Promise.all([o.reload(), p.reload(), prof.reload(), ann.reload()]);
      setNow(Date.now());
    } finally {
      refreshLock.current = false;
      setRefreshing(false);
    }
  };
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const left = now ? minutesLeft(prof.data?.pausedUntil, now) : 0;
  const accepting = now > 0 && storeAccepting(prof.data, now);
  const statusReady = typeof prof.data?.isOpen === "boolean" && !prof.error && !prof.loading && now > 0;
  const act = async (f: () => Promise<unknown>, ok: string) => {
    if (lock.current || !statusReady) return;
    lock.current = true; setBusy(true);
    try { await f(); await prof.reload(); toast.success(ok); }
    catch (e) { await prof.reload(); toast.error(te((e as Error).message)); }
    finally { lock.current = false; setBusy(false); }
  };
  const orders = o.data ?? [];
  const pending = orders.filter((x) => x.status === "pending").length;
  const sales = orders.filter((x) => x.status === "delivered").reduce((s, x) => s + x.total, 0);
  const stats = [
    { icon: ShoppingBag, label: tx("كل الطلبات"), value: orders.length.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
    { icon: Clock, label: tx("طلبات جديدة"), value: pending.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
    { icon: Wallet, label: tx("مبيعات اتسلّمت"), value: money(sales) },
    { icon: Package, label: tx("المنتجات"), value: (p.data?.length ?? 0).toLocaleString(lang === "ar" ? "ar-EG" : "en-US") },
  ];
  return (
    <StoreScreen title={t("dashboard")} logo={<img src={logo} alt="AHO" className="me-2 size-11 shrink-0 rounded-lg bg-card object-contain p-1" />} loading={o.loading || p.loading} refreshing={refreshing} hasData={o.data !== null && p.data !== null} error={o.error || p.error} onReload={() => { void refreshDashboard(); }}>
      <section className="mb-4 border-b border-border pb-4" aria-busy={busy}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-sm text-muted-foreground">{tx("استقبال الطلبات")}</p>
            <p className={`mt-1 font-bold ${accepting ? "text-primary" : "text-destructive"}`}>{!statusReady ? tx("تعذر تحميل حالة المحل") : accepting ? tx("المحل مفتوح ويستقبل طلبات") : left && prof.data?.isOpen ? tx("المحل واقف مؤقتًا") : tx("المحل مغلق حاليًا")}</p>
          </div>
          <Switch aria-label={tx("استقبال الطلبات")} checked={accepting} disabled={busy || !statusReady} onCheckedChange={(value) => void act(() => changeStoreAvailability(value), value ? tx("المحل رجع يستقبل طلبات.") : tx("المحل مقفول"))} />
        </div>
        {busy && <p role="status" className="mt-2 text-xs text-muted-foreground">{tx("جاري تأكيد الحفظ…")}</p>}
        {prof.error && <Button variant="outline" size="sm" className="mt-2" onClick={() => prof.reload()}>{tx("إعادة المحاولة")}</Button>}
      </section>
      {(() => { const r = dailyReport((o.data ?? []) as ReportOrder[]); return (
        <Link to="/app/reports" className="mb-4 flex items-center gap-3 rounded-2xl bg-brand p-4 text-brand-foreground shadow-brand">
          <BarChart3 className="size-8 text-brand-accent" />
          <div className="flex-1"><p className="text-sm opacity-80">{tx("ملخص النهارده")}</p><p className="font-extrabold">{money(r.sales)} · {r.orders.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("طلب")}{r.top[0] ? ` · ${tx("الأكتر:")} ${r.top[0].name}` : ""}</p></div>
        </Link>); })()}
      {statusReady && prof.data?.isOpen && <section className={`mb-4 rounded-2xl p-4 ${left ? "bg-destructive/10" : "border border-border bg-card"}`}>
        {left ? <div className="flex items-center gap-3"><PauseCircle className="size-8 text-destructive" /><div className="flex-1"><p className="font-bold">{tx("المحل واقف مؤقتًا")}</p><p className="text-sm text-muted-foreground">{tx("هيرجع يستقبل طلبات بعد")} {left.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("دقيقة")}</p></div><Button disabled={busy} onClick={() => act(resumeStore, tx("المحل رجع يستقبل طلبات."))}><PlayCircle /> {tx("شغّل")}</Button></div>
        : <><p className="mb-2 flex items-center gap-2 font-bold"><PauseCircle className="size-5 text-primary" /> {tx("زحمة؟ وقّف استقبال الطلبات مؤقتًا")}</p>
          <div className="grid grid-cols-3 gap-2">{PAUSE_OPTIONS.map((m) => <Button key={m} variant="outline" disabled={busy} className="h-11 font-bold" onClick={() => act(() => pauseStore(m), lang === "en" ? `Store paused for ${m} minutes.` : `المحل اتوقف ${m.toLocaleString("ar-EG")} دقيقة.`)}>{m === 60 ? tx("ساعة") : `${m.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} ${tx("د")}`}</Button>)}</div></>}
      </section>}
      {(ann.data ?? []).slice(0, 2).map((a) => <div key={a._id} className="mb-3 flex gap-3 rounded-2xl border-s-4 border-brand-accent bg-accent/40 p-3"><Megaphone className="size-5 shrink-0 text-primary" /><div><p className="font-bold">{a.title}</p><p className="text-sm">{a.body}</p></div></div>)}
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
        <Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/inventory"><Boxes /> {tx("المخزون")}</Link></Button>
        <Button asChild variant="outline" className="h-14 font-bold"><Link to="/app/share"><QrCode /> {tx("شارك محلك")}</Link></Button>
      </div>
      <h2 className="mb-2 mt-6 font-bold">{tx("آخر الطلبات")}</h2>
      <div className="space-y-2">
        {orders.slice(0, 5).map((x) => (
          <Link key={x._id} to="/app/orders" search={{ order: x._id }} className="flex items-center justify-between rounded-2xl border border-border bg-card p-3">
            <span className="font-semibold" dir="ltr">{x.orderNumber}</span>
            <span className="text-sm text-muted-foreground">{tx(STATUS_AR[x.status] ?? x.status)}</span>
            <span className="font-bold">{money(x.total)}</span>
          </Link>
        ))}
      </div>
    </StoreScreen>
  );
}
