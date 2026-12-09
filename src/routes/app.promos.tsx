import { formatMoney } from "@/lib/interface-language";
import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, TicketPercent, Layers } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, type Product } from "@/lib/api";
import { comboSaving, COUPON_AR, couponLive, createCombo, createCoupon, deleteCombo, deleteCoupon, toggleCoupon, type Combo, type Coupon, type CouponKind } from "@/lib/merchant-pro";

export const Route = createFileRoute("/app/promos")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "العروض والكوبونات — AHO Partner" }, { name: "description", content: "كوبونات خصم وعروض كومبو لمحلك." }, { property: "og:title", content: "العروض والكوبونات — AHO Partner" }, { property: "og:description", content: "كوبونات خصم وعروض كومبو لمحلك." }] }),
  component: Page,
});
const today = () => new Date().toISOString().slice(0, 10);
const plus = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
function Page() {
  const { tx, lang, te } = useI18n();
  const money = (value: number) => formatMoney(value, lang);
  const [tab, setTab] = useState<"coupons" | "combos">("coupons");
  const coupons = useStoreData<Coupon[]>("/store/coupons");
  const combos = useStoreData<Combo[]>("/store/combos");
  const products = useStoreData<Product[]>("/store/products");
  const [f, setF] = useState({ code: "", kind: "percent" as CouponKind, value: "10", startsAt: today(), endsAt: plus(7), productId: "" });
  const [cb, setCb] = useState({ name: "", ids: [] as string[], price: "" });
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok: string, after: () => void) => { setBusy(true); try { await fn(); toast.success(ok); after(); } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); } };
  const plist = products.data ?? [];
  const name = (id: string) => plist.find((p) => p._id === id)?.name ?? tx("منتج");
  let saving = 0; try { saving = comboSaving(cb.ids, Math.round(Number(cb.price) * 100), plist); } catch { saving = 0; }
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("العروض والكوبونات")} back />
      <div className="grid grid-cols-2 gap-2 p-3">
        <Button variant={tab === "coupons" ? "default" : "outline"} className="h-11 font-bold" onClick={() => setTab("coupons")}><TicketPercent /> {tx("كوبونات")}</Button>
        <Button variant={tab === "combos" ? "default" : "outline"} className="h-11 font-bold" onClick={() => setTab("combos")}><Layers /> {tx("كومبو")}</Button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8">
        {tab === "coupons" ? <>
          <fieldset disabled={busy || !!coupons.error || coupons.loading} className="space-y-3 rounded-2xl border border-border bg-card p-4 disabled:opacity-60">
            <p className="font-bold">{tx("عرض جديد")}</p>
            <div className="grid grid-cols-3 gap-2">{(Object.keys(COUPON_AR) as CouponKind[]).map((k) => <Button key={k} type="button" variant={f.kind === k ? "default" : "outline"} className="h-auto min-h-11 whitespace-normal text-xs font-bold" onClick={() => setF({ ...f, kind: k })}>{tx(COUPON_AR[k])}</Button>)}</div>
            <Input placeholder={tx("كود الخصم (مثلاً AHO20)")} dir="ltr" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} className="h-11" aria-label={tx("كود الخصم")} />
            {f.kind === "percent" && <Input type="number" min={5} max={90} value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} className="h-11" aria-label={tx("نسبة الخصم")} placeholder={tx("النسبة ٪")} />}
            {f.kind === "bogo" && <select value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })} className="h-11 w-full rounded-md border border-input bg-background px-3" aria-label={tx("المنتج")}><option value="">{tx("اختار المنتج")}</option>{plist.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>}
            <div className="grid grid-cols-2 gap-2"><label className="text-xs">{tx("من")}<Input type="date" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} className="h-11" /></label><label className="text-xs">{tx("لحد")}<Input type="date" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} className="h-11" /></label></div>
            <Button disabled={busy} className="h-12 w-full font-bold" onClick={() => run(() => createCoupon({ code: f.code, kind: f.kind, value: Number(f.value), startsAt: new Date(f.startsAt).toISOString(), endsAt: new Date(`${f.endsAt}T23:59:59`).toISOString(), ...(f.productId ? { productId: f.productId } : {}) }), tx("العرض اتعمل."), () => { setF({ ...f, code: "" }); void coupons.reload(); })}>{tx("اعمل العرض")}</Button>
          </fieldset>
          {coupons.error && <p role="alert" className="text-center text-sm text-muted-foreground">{te(coupons.error)}</p>}
          {(coupons.data ?? []).map((c) => (
            <article key={c._id} className="flex items-center gap-3 rounded-2xl border border-dashed border-primary bg-card p-3">
              <div className="flex-1"><p className="font-extrabold" dir="ltr">{c.code}</p><p className="text-sm">{tx(COUPON_AR[c.kind])}{c.kind === "percent" ? ` ${c.value}${lang === "en" ? "%" : "٪"}` : ""}{c.productId ? ` — ${name(c.productId)}` : ""}</p>
                <p className="text-xs text-muted-foreground">{tx("لحد")}{new Date(c.endsAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")} · <span className={couponLive(c) ? "text-primary" : "text-destructive"}>{couponLive(c) ? tx("شغال") : tx("متوقف")}</span></p></div>
              <Switch checked={c.active} onCheckedChange={(v) => run(() => toggleCoupon(c._id, v), v ? tx("العرض اتفعّل.") : tx("العرض اتوقف."), coupons.reload)} aria-label={`${tx("تفعيل")} ${c.code}`} />
              <Button variant="ghost" size="icon" aria-label={tx("حذف")} onClick={() => window.confirm(tx("تحذف العرض؟")) && run(() => deleteCoupon(c._id), tx("اتحذف."), coupons.reload)}><Trash2 className="text-destructive" /></Button>
            </article>))}
        </> : <>
          <fieldset disabled={busy || !!combos.error || combos.loading} className="space-y-3 rounded-2xl border border-border bg-card p-4 disabled:opacity-60">
            <p className="font-bold">{tx("كومبو جديد")}</p>
            <Input placeholder={tx("اسم الكومبو (مثلاً وجبة العيلة)")} value={cb.name} onChange={(e) => setCb({ ...cb, name: e.target.value })} className="h-11" aria-label={tx("اسم الكومبو")} />
            <div className="flex flex-wrap gap-2">{plist.map((p) => { const on = cb.ids.includes(p._id); return <Button key={p._id} type="button" size="sm" variant={on ? "default" : "outline"} onClick={() => setCb({ ...cb, ids: on ? cb.ids.filter((x) => x !== p._id) : [...cb.ids, p._id] })}>{p.name} · {money(p.price)}</Button>; })}</div>
            <Input type="number" placeholder={tx("سعر الكومبو بالجنيه")} value={cb.price} onChange={(e) => setCb({ ...cb, price: e.target.value })} className="h-11" aria-label={tx("سعر الكومبو")} />
            {saving > 0 && <p className="text-sm font-bold text-primary">{tx("العميل هيوفّر")}{money(saving)}</p>}
            <Button disabled={busy} className="h-12 w-full font-bold" onClick={() => run(async () => { const price = Math.round(Number(cb.price) * 100); comboSaving(cb.ids, price, plist); if (!cb.name.trim()) throw new Error(tx("اكتب اسم الكومبو.")); await createCombo({ name: cb.name.trim(), productIds: cb.ids, price }); }, tx("الكومبو اتعمل."), () => { setCb({ name: "", ids: [], price: "" }); void combos.reload(); })}>{tx("اعمل الكومبو")}</Button>
          </fieldset>
          {combos.error && <p role="alert" className="text-center text-sm text-muted-foreground">{te(combos.error)}</p>}
          {(combos.data ?? []).map((c) => (
            <article key={c._id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
              <div className="flex-1"><p className="font-bold">{c.name}</p><p className="text-xs text-muted-foreground">{c.productIds.map(name).join(" + ")}</p><p className="font-extrabold text-primary">{money(c.price)}</p></div>
              <Button variant="ghost" size="icon" aria-label={tx("حذف")} onClick={() => window.confirm(tx("تحذف الكومبو؟")) && run(() => deleteCombo(c._id), tx("اتحذف."), combos.reload)}><Trash2 className="text-destructive" /></Button>
            </article>))}
        </>}
      </div>
    </div>
  );
}
