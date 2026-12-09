import { useI18n } from "@/lib/i18n";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Camera, Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useStoreData } from "@/hooks/use-store-data";
import { updateProfile, uploadImage, type StoreProfile } from "@/lib/api";
import { StoreLocationPicker } from "@/components/StoreLocationPicker";
import { fromGeo, toGeo, type LatLng } from "@/lib/store-location";

export const Route = createFileRoute("/app/store")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "بيانات المحل — AHO Partner" }, { name: "description", content: "عدّل اسم محلك وصوره ومواعيده." }, { property: "og:title", content: "بيانات المحل — AHO Partner" }, { property: "og:description", content: "عدّل اسم محلك وصوره ومواعيده." }] }),
  component: Page,
});

function Page() {
  const { tx, lang, te } = useI18n();
  const router = useRouter();
  const { data, loading, error, reload } = useStoreData<StoreProfile>("/store/profile");
  const [f, setF] = useState({ name: "", description: "", address: "", phone: "", deliveryFee: "", minOrder: "", etaMinutes: "", isOpen: true, logo: "", cover: "", location: null as LatLng | null });
  const [busy, setBusy] = useState("");
  const dirty = useRef(false);
  const revision = useRef(0);
  useEffect(() => { if (data && !dirty.current) setF({ name: data.name ?? "", description: data.description ?? "", address: data.address ?? "", phone: data.phone ?? "", deliveryFee: data.deliveryFee != null ? String(data.deliveryFee / 100) : "", minOrder: data.minOrder != null ? String(data.minOrder / 100) : "", etaMinutes: data.etaMinutes != null ? String(data.etaMinutes) : "", isOpen: data.isOpen ?? true, logo: data.logo ?? "", cover: data.cover ?? "", location: fromGeo(data.location) }); }, [data]);
  const set = (p: Partial<typeof f>) => { dirty.current = true; revision.current++; setF((x) => ({ ...x, ...p })); };
  const pick = (kind: "logo" | "cover") => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = async () => { const file = i.files?.[0]; if (!file) return; setBusy(kind); try { set({ [kind]: await uploadImage(file, kind) }); toast.success(tx("الصورة اترفعت. اضغط حفظ.")); } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(""); } }; i.click(); };
  const money = (v: string) => { const n = Number(v.replace(",", ".")); return v.trim() && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined; };
  const save = async () => {
    if (f.name.trim().length < 2) { toast.error(tx("اكتب اسم المحل.")); return; }
    const savedRevision = revision.current;
    setBusy("save");
    try {
      await updateProfile({ name: f.name.trim(), description: f.description.trim(), address: f.address.trim(), isOpen: f.isOpen, deliveryFee: money(f.deliveryFee), minOrder: money(f.minOrder), etaMinutes: Number(f.etaMinutes) || undefined, logo: f.logo || undefined, cover: f.cover || undefined, ...(f.location ? { location: toGeo(f.location) } : {}) });
      // Only a successful save of the current draft may resume form synchronization.
      if (revision.current === savedRevision) dirty.current = false;
      toast.success(tx("بيانات المحل اتحفظت.")); await reload();
    } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(""); }
  };
  const field = (label: string, el: ReactNode) => <label className="block space-y-1"><span className="text-sm font-bold">{label}</span>{el}</label>;
  return (
    <div className="flex h-full flex-col">
      <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-2 py-2 text-brand-foreground shadow-brand">
        <Button variant="ghost" size="icon" aria-label={tx("رجوع")} onClick={() => router.history.back()} className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"><ArrowRight /></Button>
        <h1 className="flex-1 text-lg font-bold">{tx("بيانات المحل")}</h1>
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-8">
        {error && <p role="alert" className="text-destructive">{te(error)} <Button onClick={reload}>{tx("إعادة المحاولة")}</Button></p>}
        {!data ? <Skeleton className="h-64 w-full rounded-2xl" /> : <>
          <div className="relative">
            <button type="button" onClick={() => pick("cover")} className="block h-36 w-full overflow-hidden rounded-2xl bg-muted" aria-label={tx("تغيير صورة الغلاف")}>
              {f.cover ? <img src={f.cover} alt={tx("غلاف المحل")} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-sm text-muted-foreground"><Camera /> {tx("صورة الغلاف")}</span>}
            </button>
            <button type="button" onClick={() => pick("logo")} className="absolute -bottom-8 start-4 size-20 overflow-hidden rounded-2xl border-4 border-card bg-accent shadow" aria-label={tx("تغيير لوجو المحل")}>
              {f.logo ? <img src={f.logo} alt={tx("لوجو المحل")} className="size-full object-cover" /> : <Store className="m-auto size-8 text-accent-foreground" />}
            </button>
            {busy === "logo" || busy === "cover" ? <span className="absolute end-3 top-3 rounded-full bg-card px-3 py-1 text-xs font-bold">{tx("بيرفع الصورة...")}</span> : null}
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 pt-10">
            <div><p className="font-bold">{f.isOpen ? tx("المحل مفتوح") : tx("المحل مقفول")}</p><p className="text-xs text-muted-foreground">{tx("لما تقفل المحل العملاء مش هيقدروا يطلبوا.")}</p></div>
            <Switch checked={f.isOpen} onCheckedChange={(v) => set({ isOpen: v })} aria-label={tx("المحل مفتوح")} />
          </div>
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            {field(tx("اسم المحل"), <Input value={f.name} onChange={(e) => set({ name: e.target.value })} className="h-12" />)}
            {field(tx("وصف المحل"), <Textarea value={f.description} onChange={(e) => set({ description: e.target.value })} rows={3} />)}
            {field(tx("العنوان"), <Input value={f.address} onChange={(e) => set({ address: e.target.value })} className="h-12" />)}
            {field(tx("رقم التليفون"), <Input value={f.phone} disabled dir="ltr" className="h-12 text-end" />)}
            <Button asChild variant="outline"><Link to="/app/products">{tx("الأقسام")}</Link></Button>
            <div className="grid grid-cols-3 items-end gap-2 [&_input]:text-center [&_span]:block [&_span]:truncate [&_span]:text-center [&_span]:text-xs">
              {field(tx("التوصيل (ج.م)"), <Input inputMode="decimal" value={f.deliveryFee} onChange={(e) => set({ deliveryFee: e.target.value })} className="h-12" />)}
              {field(tx("أقل طلب (ج.م)"), <Input inputMode="decimal" value={f.minOrder} onChange={(e) => set({ minOrder: e.target.value })} className="h-12" />)}
              {field(tx("التجهيز (دقيقة)"), <Input inputMode="numeric" value={f.etaMinutes} onChange={(e) => set({ etaMinutes: e.target.value })} className="h-12" />)}
            </div>
          </div>
          <StoreLocationPicker value={f.location} onChange={(location) => set({ location })} />
          <Button disabled={!!busy || !!error} onClick={save} className="h-12 w-full text-base font-bold">{busy === "save" ? tx("بيحفظ...") : tx("حفظ بيانات المحل")}</Button>
        </>}
      </div>
    </div>
  );
}
