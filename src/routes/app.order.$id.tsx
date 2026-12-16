import { orderRank as RANK } from "@/lib/order-stages";
import { formatMoney } from "@/lib/interface-language";
import { useStoreData } from "@/hooks/use-store-data";
import { RejectOrderDialog } from "@/components/RejectOrderDialog";
import { useI18n } from "@/lib/i18n";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LiveHandoverCamera } from "@/components/LiveHandoverCamera";
import { MapView } from "@/components/StoreLocationPicker";
import { PickupConfirmation } from "@/components/PickupConfirmation";
import { ArrowRight, Bike, Camera, Check, MapPin, MessageCircle, Phone, Printer, Headphones } from "lucide-react";
import { acceptWithPrep, kitchenTicket, PREP_OPTIONS, printTicket, waLink } from "@/lib/merchant-extras";
import { APP_CONFIG } from "@/config/app";
import { OrderChat, OrderEdit } from "@/components/OrderTools";
import { rejectWithReason } from "@/lib/merchant-pro";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { egp, markReady, merchantAccessToken, STATUS_AR, submitHandover, uploadImage, type OrderDetail, type Rider, type StoreProfile } from "@/lib/api";
import { decodePolyline } from "@/lib/map-tiles";
import { computeMerchantRoute } from "@/lib/maps-routes.functions";
import { fromGeo, type LatLng } from "@/lib/store-location";

export const Route = createFileRoute("/app/order/$id")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "تفاصيل الطلب — AHO Partner" }, { name: "description", content: "حالة الطلب ومكان المندوب وصورة التسليم." }, { property: "og:title", content: "تفاصيل الطلب — AHO Partner" }, { property: "og:description", content: "حالة الطلب ومكان المندوب وصورة التسليم." }] }),
  component: Page,
});

const STEPS = [
  { key: "pending", label: "الطلب وصل", at: "createdAt" },
  { key: "accepted", label: "قبلت الطلب", at: "acceptedAt" },
  { key: "ready", label: "الطلب جاهز", at: "readyAt" },
  { key: "picked_up", label: "المندوب استلم", at: "pickedUpAt" },
  { key: "on_the_way", label: "في الطريق للعميل", at: "" },
  { key: "delivered", label: "اتسلّم للعميل", at: "deliveredAt" },
] as const;
const riderOf = (o: OrderDetail): Rider | null => o.rider ?? (typeof o.riderId === "object" ? o.riderId : o.riderId ? {} : null);


function Page() {
  const { tx, lang, te } = useI18n();
  const time = (v?: string) => v ? new Date(v).toLocaleTimeString(lang === "en" ? "en-US" : "ar-EG", { hour: "numeric", minute: "2-digit" }) : "";
  const money = (value: number) => formatMoney(value, lang);
  const { id } = Route.useParams();
  const router = useRouter();
  const { data: o, error: err, reload: load } = useStoreData<OrderDetail>(`/store/orders/${encodeURIComponent(id)}`);
  const [busy, setBusy] = useState(false);
  const [prep, setPrep] = useState(20);
  const [rejecting, setRejecting] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const rank = o ? (RANK[o.status] ?? -1) : -1;
  const pickup = o?.fulfillment === "pickup";
  const live = !!o && !pickup && !!riderOf(o) && rank >= 2 && rank < 5;
  const tracking = useStoreData<{ location?: { lat: number; lng: number }; destination?: { lat: number; lng: number }; rider?: Rider }>(live ? `/store/orders/${encodeURIComponent(id)}/tracking` : "");
  const storeProfile = useStoreData<StoreProfile>(live ? "/store/profile" : "");
  const loc = tracking.data?.location ?? (typeof tracking.data?.rider?.lat === "number" && typeof tracking.data.rider.lng === "number" ? { lat: tracking.data.rider.lat, lng: tracking.data.rider.lng } : null);
  const routeDest: LatLng | null = tracking.data?.destination ?? (rank <= 2 ? fromGeo(storeProfile.data?.location) : null);
  const [routeInfo, setRouteInfo] = useState<{ points: LatLng[]; km: number; etaMin: number } | null>(null);
  const lastOriginKey = useRef("");
  useEffect(() => {
    if (!mapVisible || !loc || !routeDest) return;
    const originKey = `${Math.round(loc.lat * 2000)}:${Math.round(loc.lng * 2000)}>${Math.round(routeDest.lat * 2000)}:${Math.round(routeDest.lng * 2000)}`;
    if (lastOriginKey.current === originKey) return;
    lastOriginKey.current = originKey;
    let dead = false;
    void (async () => {
      try {
        const token = await merchantAccessToken();
        const res = await computeMerchantRoute({ data: { token, origin: loc, destination: routeDest } });
        if (!dead && res.ok) {
          setRouteInfo({ points: decodePolyline(res.encodedPolyline), km: Math.round((res.distanceMeters / 1000) * 10) / 10, etaMin: Math.max(1, Math.round(res.durationSeconds / 60)) });
        }
      } catch { /* map stays visible with rider marker even if route fails */ }
    })();
    return () => { dead = true; };
  }, [mapVisible, loc, routeDest]);
  const trackNote = tracking.error;
  const run = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast.success(ok); await load(); } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); } };
  const onPhoto = (f?: File) => f && run(async () => submitHandover(id, await uploadImage(f, "handover", id)), tx("صورة التسليم اترفعت. الطلب هيتعلّم مستلم بعد ما المندوب يأكد."));
  const rider = o ? riderOf(o) : null;
  const proof = o?.proofs?.find((p) => p.url);
  const back = () => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/app/orders", search: { order: undefined } }));

  return (
    <div className="flex h-full flex-col">
      <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-2 py-2 text-brand-foreground shadow-brand">
        <Button variant="ghost" size="icon" aria-label={tx("رجوع")} onClick={back} className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"><ArrowRight className="ltr:rotate-180" /></Button>
        <h1 className="flex-1 truncate text-lg font-bold">{tx("طلب")} <span dir="ltr">{o?.orderNumber ?? ""}</span></h1>
        {o && <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-bold text-accent-foreground">{tx(STATUS_AR[o.status] ?? o.status)}</span>}
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-8">
        {err && o && <p role="alert" className="bg-muted p-3 text-sm">{te(err)}</p>}
        {err && !o ? <div className="space-y-3 py-12 text-center"><p className="font-semibold">{te(err)}</p><Button onClick={load}>{tx("حاول تاني")}</Button></div>
        : !o ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        : <>
          {(o.status === "cancelled" || o.status === "rejected") ? <p className="rounded-2xl bg-destructive/10 p-4 font-bold text-destructive">{tx("الطلب ده")}{tx(STATUS_AR[o.status] ?? o.status)}.</p> : (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="mb-3 font-bold">{tx("مراحل الطلب")}</h2>
              <ol className="space-y-3">
                {STEPS.filter((s) => !pickup || !["picked_up", "on_the_way"].includes(s.key)).map((s, n) => { const done = (RANK[s.key] ?? 0) <= rank; const at = s.at ? (o as Record<string, unknown>)[s.at] as string | undefined : undefined; return (
                  <li key={s.key} className="flex items-center gap-3">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{done ? <Check className="size-4" /> : (n + 1).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</span>
                    <span className={`flex-1 ${done ? "font-bold" : "text-muted-foreground"} ${n === rank ? "text-primary" : ""}`}>{tx(s.label)}</span>
                    <span className="text-xs text-muted-foreground">{done ? time(at) : ""}</span>
                  </li>); })}
              </ol>
            </section>)}

          {o.status === "pending" && <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-2 font-bold">{tx("وقت التحضير")}</h2>
            <div className="grid grid-cols-3 gap-2">{PREP_OPTIONS.map((m) => <Button key={m} type="button" variant={prep === m ? "default" : "outline"} className="h-11 font-bold" onClick={() => setPrep(m)}>{m.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("د")}</Button>)}</div>
          </section>}
          {o.status === "pending" && <div className="flex gap-2">
            <Button disabled={busy} className="h-12 flex-1 font-bold" onClick={() => run(() => acceptWithPrep(id, prep), lang === "en" ? `Order accepted — ready in ${prep} minutes.` : `تم قبول الطلب — جاهز خلال ${prep.toLocaleString("ar-EG")} دقيقة.`)}>{tx("قبول الطلب")}</Button>
            <Button variant="outline" disabled={busy} className="h-12 flex-1 border-destructive font-bold text-destructive" onClick={() => setRejecting(true)}>{tx("رفض")}</Button>
          </div>}
          {rank === 1 && <Button disabled={busy} className="h-12 w-full font-bold" onClick={() => run(() => markReady(id), tx("تم تجهيز الطلب. المندوب هيتبلغ."))}>{tx("الطلب جاهز للاستلام")}</Button>}

          <PickupConfirmation key={id} order={o} reload={load} />
          {!pickup && <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Bike className="size-5 text-primary" /> {tx("المندوب")}</h2>
            {!rider ? <p className="text-sm text-muted-foreground">{rank >= 5 ? tx("الطلب اتسلّم.") : tx("لسه مفيش مندوب اتعيّن للطلب. هيظهر هنا أول ما حد يقبله.")}</p> : <>
              <div className="flex items-center gap-3">
                <div className="grid size-12 place-items-center rounded-full bg-accent font-extrabold text-accent-foreground">{(rider.name ?? (lang === "en" ? "R" : "م")).slice(0, 1)}</div>
                <div className="min-w-0 flex-1"><p className="font-bold">{rider.name ?? tx("مندوب أهو")}</p>{rider.vehicle && <p className="text-xs text-muted-foreground">{rider.vehicle}</p>}</div>
                {rider.phone && <a href={waLink(rider.phone, `${tx("بخصوص طلب")} ${o.orderNumber}`)} target="_blank" rel="noreferrer" aria-label={tx("واتساب المندوب")} className="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground"><MessageCircle className="size-5" /></a>}
                {rider.phone && <a href={`tel:${rider.phone}`} aria-label={tx("اتصل بالمندوب")} className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground"><Phone className="size-5" /></a>}
              </div>
              {live && (loc ? mapVisible ? <div className="mt-3 h-56 w-full overflow-hidden rounded-xl border border-border"><MapView center={loc} interactive={false} pinLabel={tx("مكان المندوب")} route={routeInfo?.points} destination={routeDest} /></div> : <div className="mt-3 space-y-2"><p className="text-sm text-muted-foreground">{tx("عرض الخريطة بيشارك موقع المندوب وعنوان اتصال جهازك مع خدمة خرائط Google (أو OpenStreetMap تلقائياً).")}</p><Button variant="outline" onClick={() => setMapVisible(true)}><MapPin />{tx("عرض الخريطة")}</Button></div>
                : <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" />{trackNote ? te(trackNote) : tx("بنجيب مكان المندوب...")}</p>)}
              {(routeInfo?.etaMin || o.etaMinutes) && rank < 5 ? (
                <p className="mt-2 text-sm">
                  {tx("الوقت المتوقع للتوصيل:")} <b>{(routeInfo?.etaMin ?? o.etaMinutes ?? 0).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("دقيقة")}</b>
                  {routeInfo ? <span className="ms-2 text-muted-foreground">({routeInfo.km.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} {tx("كم")})</span> : null}
                </p>
              ) : null}
            </>}
          </section>}

          {!pickup && (rank === 1 || rank === 2 || proof) && <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-1 flex items-center gap-2 font-bold"><Camera className="size-5 text-primary" /> {tx("صورة التسليم للمندوب")}</h2>
            {proof ? <img src={proof.url} alt={tx("صورة تسليم الطلب")} className="mt-2 max-h-72 w-full rounded-xl object-cover" /> : <>
              <p className="mb-3 text-sm text-muted-foreground">{tx("صوّر الطلب وهو بيتسلّم للمندوب علشان يبقى عندك إثبات.")}</p>
              <LiveHandoverCamera disabled={busy} onPhoto={async (f) => { await onPhoto(f); }} />
            </>}
          </section>}

          {rank >= 0 && rank < 3 && <OrderEdit id={id} items={o.items ?? []} />}
          {rank >= 0 && rank < 5 && <OrderChat id={id} />}
          <section className="rounded-2xl border border-border bg-card p-4 text-sm">
            <h2 className="mb-2 text-base font-bold">{tx("محتوى الطلب")}</h2>
            <ul className="space-y-1">{o.items?.map((i, n) => <li key={n} className="flex justify-between gap-2"><span>{i.quantity.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}</ul>
            {o.notes && <p className="mt-2 rounded-lg bg-accent/40 p-2">{tx("ملاحظة:")} {o.notes}</p>}
            <div className="mt-3 flex justify-between border-t border-border pt-2 text-base font-extrabold"><span>{tx("الإجمالي (")}{o.paymentMethod === "cash" ? tx("كاش") : tx("أونلاين")})</span><span className="text-primary">{money(o.total)}</span></div>
            {o.address && <p className="mt-2 flex items-center gap-1 text-muted-foreground"><MapPin className="size-4" />{[o.address.zoneNameAr, o.address.line1].filter(Boolean).join("، ")}</p>}
          </section>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-12 font-bold" onClick={() => printTicket(kitchenTicket(o, undefined, lang), lang).catch((e) => toast.error(te((e as Error).message)))}><Printer /> {tx("طباعة البون")}</Button>
            <Button asChild variant="outline" className="h-12 font-bold"><a href={APP_CONFIG.supportWhatsapp ? waLink(APP_CONFIG.supportWhatsapp, `${tx("مشكلة في طلب")} ${o.orderNumber}`) : `mailto:${APP_CONFIG.supportEmail}?subject=${encodeURIComponent(`${tx("طلب")} ${o.orderNumber}`)}`}><Headphones /> {tx("دعم أهو")}</a></Button>
          </div>
        </>}
      </div>
      <RejectOrderDialog open={rejecting} onOpenChange={setRejecting} busy={busy} onConfirm={async (reason) => { setBusy(true); try { await rejectWithReason(id, reason); setRejecting(false); await load(); toast.success(tx("تم رفض الطلب.")); } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); } }} />
    </div>
  );
}
