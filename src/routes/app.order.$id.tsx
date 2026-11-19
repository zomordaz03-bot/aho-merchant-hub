import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Bike, Camera, Check, MapPin, MessageCircle, Phone, Printer, Headphones } from "lucide-react";
import { acceptWithPrep, kitchenTicket, PREP_OPTIONS, printTicket, waLink } from "@/lib/merchant-extras";
import { APP_CONFIG } from "@/config/app";
import { OrderChat, OrderEdit } from "@/components/OrderTools";
import { REJECT_REASONS, rejectWithReason } from "@/lib/merchant-pro";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { egp, getOrder, getTracking, markReady, STATUS_AR, submitHandover, uploadImage, type OrderDetail, type Rider } from "@/lib/api";

export const Route = createFileRoute("/app/order/$id")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "تفاصيل الطلب — أهو للتجار" }, { name: "description", content: "حالة الطلب ومكان المندوب وصورة التسليم." }, { property: "og:title", content: "تفاصيل الطلب — أهو للتجار" }, { property: "og:description", content: "حالة الطلب ومكان المندوب وصورة التسليم." }] }),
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
const RANK: Record<string, number> = { pending: 0, accepted: 1, confirmed: 1, preparing: 1, ready: 2, arriving_pickup: 2, picked_up: 3, on_the_way: 4, delivered: 5 };
const riderOf = (o: OrderDetail): Rider | null => o.rider ?? (typeof o.riderId === "object" ? o.riderId : o.riderId ? {} : null);
const time = (v?: string) => (v ? new Date(v).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" }) : "");

function Page() {
  const { id } = Route.useParams();
  const router = useRouter();
  const [o, setO] = useState<OrderDetail | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [prep, setPrep] = useState(20);
  const [rejecting, setRejecting] = useState(false);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [trackNote, setTrackNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { try { setO(await getOrder(id)); setErr(""); } catch (e) { setErr((e as Error).message); } }, [id]);
  useEffect(() => { void load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  const rank = o ? (RANK[o.status] ?? -1) : -1;
  const live = !!o && riderOf(o) && rank >= 2 && rank < 5;
  useEffect(() => {
    if (!live) return;
    const poll = () => getTracking(id).then((t) => { const l = t.location ?? (t.rider?.lat ? { lat: t.rider.lat, lng: t.rider.lng! } : null); setLoc(l); setTrackNote(""); })
      .catch(() => setTrackNote("مكان المندوب المباشر هيظهر هنا أول ما السيرفر يفعّل خدمة التتبع."));
    poll(); const t = setInterval(poll, 10000); return () => clearInterval(t);
  }, [live, id]);
  const run = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast.success(ok); await load(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  const onPhoto = (f?: File) => f && run(async () => submitHandover(id, await uploadImage(f, "handover")), "صورة التسليم اترفعت والطلب اتسلّم للمندوب.");
  const rider = o ? riderOf(o) : null;
  const proof = o?.proofs?.find((p) => p.url);
  const back = () => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/app/orders", search: { order: undefined } }));

  return (
    <div className="flex h-full flex-col">
      <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-2 py-2 text-brand-foreground shadow-brand">
        <Button variant="ghost" size="icon" aria-label="رجوع" onClick={back} className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"><ArrowRight /></Button>
        <h1 className="flex-1 truncate text-lg font-bold">طلب <span dir="ltr">{o?.orderNumber ?? ""}</span></h1>
        {o && <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-bold text-accent-foreground">{STATUS_AR[o.status] ?? o.status}</span>}
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-8">
        {err ? <div className="space-y-3 py-12 text-center"><p className="font-semibold">{err}</p><Button onClick={load}>حاول تاني</Button></div>
        : !o ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        : <>
          {(o.status === "cancelled" || o.status === "rejected") ? <p className="rounded-2xl bg-destructive/10 p-4 font-bold text-destructive">الطلب ده {STATUS_AR[o.status]}.</p> : (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="mb-3 font-bold">مراحل الطلب</h2>
              <ol className="space-y-3">
                {STEPS.map((s, n) => { const done = n <= rank; const at = s.at ? (o as Record<string, unknown>)[s.at] as string | undefined : undefined; return (
                  <li key={s.key} className="flex items-center gap-3">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{done ? <Check className="size-4" /> : (n + 1).toLocaleString("ar-EG")}</span>
                    <span className={`flex-1 ${done ? "font-bold" : "text-muted-foreground"} ${n === rank ? "text-primary" : ""}`}>{s.label}</span>
                    <span className="text-xs text-muted-foreground">{done ? time(at) : ""}</span>
                  </li>); })}
              </ol>
            </section>)}

          {o.status === "pending" && <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-2 font-bold">وقت التحضير</h2>
            <div className="grid grid-cols-3 gap-2">{PREP_OPTIONS.map((m) => <Button key={m} type="button" variant={prep === m ? "default" : "outline"} className="h-11 font-bold" onClick={() => setPrep(m)}>{m.toLocaleString("ar-EG")} د</Button>)}</div>
          </section>}
          {o.status === "pending" && <div className="flex gap-2">
            <Button disabled={busy} className="h-12 flex-1 font-bold" onClick={() => run(() => acceptWithPrep(id, prep), `تم قبول الطلب — جاهز خلال ${prep.toLocaleString("ar-EG")} دقيقة.`)}>قبول الطلب</Button>
            <Button variant="outline" disabled={busy} className="h-12 flex-1 border-destructive font-bold text-destructive" onClick={() => setRejecting((v) => !v)}>رفض</Button>
          </div>}
          {o.status === "pending" && rejecting && <section className="rounded-2xl border border-destructive/40 bg-card p-4">
            <h2 className="mb-2 font-bold">سبب الرفض</h2>
            <div className="grid grid-cols-2 gap-2">{REJECT_REASONS.map((r) => <Button key={r} variant="outline" disabled={busy} className="h-11" onClick={() => run(() => rejectWithReason(id, r), "تم رفض الطلب.")}>{r}</Button>)}</div>
          </section>}
          {rank === 1 && <Button disabled={busy} className="h-12 w-full font-bold" onClick={() => run(() => markReady(id), "تم تجهيز الطلب. المندوب هيتبلغ.")}>الطلب جاهز للاستلام</Button>}

          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Bike className="size-5 text-primary" /> المندوب</h2>
            {!rider ? <p className="text-sm text-muted-foreground">{rank >= 5 ? "الطلب اتسلّم." : "لسه مفيش مندوب اتعيّن للطلب. هيظهر هنا أول ما حد يقبله."}</p> : <>
              <div className="flex items-center gap-3">
                <div className="grid size-12 place-items-center rounded-full bg-accent font-extrabold text-accent-foreground">{(rider.name ?? "م").slice(0, 1)}</div>
                <div className="min-w-0 flex-1"><p className="font-bold">{rider.name ?? "مندوب أهو"}</p>{rider.vehicle && <p className="text-xs text-muted-foreground">{rider.vehicle}</p>}</div>
                {rider.phone && <a href={waLink(rider.phone, `بخصوص طلب ${o.orderNumber}`)} target="_blank" rel="noreferrer" aria-label="واتساب المندوب" className="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground"><MessageCircle className="size-5" /></a>}
                {rider.phone && <a href={`tel:${rider.phone}`} aria-label="اتصل بالمندوب" className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground"><Phone className="size-5" /></a>}
              </div>
              {live && (loc ? <iframe title="مكان المندوب" className="mt-3 h-56 w-full rounded-xl border-0" src={`https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - 0.006},${loc.lat - 0.004},${loc.lng + 0.006},${loc.lat + 0.004}&layer=mapnik&marker=${loc.lat},${loc.lng}`} />
                : <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" />{trackNote || "بنجيب مكان المندوب..."}</p>)}
              {o.etaMinutes && rank < 5 ? <p className="mt-2 text-sm">الوقت المتوقع للتوصيل: <b>{o.etaMinutes.toLocaleString("ar-EG")} دقيقة</b></p> : null}
            </>}
          </section>

          {(rank === 1 || rank === 2 || proof) && <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-1 flex items-center gap-2 font-bold"><Camera className="size-5 text-primary" /> صورة التسليم للمندوب</h2>
            {proof ? <img src={proof.url} alt="صورة تسليم الطلب" className="mt-2 max-h-72 w-full rounded-xl object-cover" /> : <>
              <p className="mb-3 text-sm text-muted-foreground">صوّر الطلب وهو بيتسلّم للمندوب علشان يبقى عندك إثبات.</p>
              <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
              <Button disabled={busy} variant="secondary" className="h-12 w-full font-bold" onClick={() => file.current?.click()}><Camera /> صوّر وسلّم للمندوب</Button>
            </>}
          </section>}

          {rank >= 0 && rank < 3 && <OrderEdit id={id} items={o.items ?? []} />}
          {rank >= 0 && rank < 5 && <OrderChat id={id} />}
          <section className="rounded-2xl border border-border bg-card p-4 text-sm">
            <h2 className="mb-2 text-base font-bold">محتوى الطلب</h2>
            <ul className="space-y-1">{o.items?.map((i, n) => <li key={n} className="flex justify-between gap-2"><span>{i.quantity.toLocaleString("ar-EG")} × {i.name}</span><span>{egp(i.price * i.quantity)}</span></li>)}</ul>
            {o.notes && <p className="mt-2 rounded-lg bg-accent/40 p-2">ملاحظة: {o.notes}</p>}
            <div className="mt-3 flex justify-between border-t border-border pt-2 text-base font-extrabold"><span>الإجمالي ({o.paymentMethod === "cash" ? "كاش" : "أونلاين"})</span><span className="text-primary">{egp(o.total)}</span></div>
            {o.address && <p className="mt-2 flex items-center gap-1 text-muted-foreground"><MapPin className="size-4" />{[o.address.zoneNameAr, o.address.line1].filter(Boolean).join("، ")}</p>}
          </section>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-12 font-bold" onClick={() => printTicket(kitchenTicket(o)).catch((e) => toast.error((e as Error).message))}><Printer /> طباعة البون</Button>
            <Button asChild variant="outline" className="h-12 font-bold"><a href={APP_CONFIG.supportWhatsapp ? waLink(APP_CONFIG.supportWhatsapp, `مشكلة في طلب ${o.orderNumber}`) : `mailto:${APP_CONFIG.supportEmail}?subject=${encodeURIComponent(`طلب ${o.orderNumber}`)}`}><Headphones /> دعم أهو</a></Button>
          </div>
        </>}
      </div>
    </div>
  );
}
