import { createFileRoute } from "@tanstack/react-router";
import { ScanLine, Plus, Pencil } from "lucide-react";
import { ProductForm } from "@/components/ProductForm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { egp, setProductAvailable, type Product } from "@/lib/api";
import { scanBarcode, isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "المنتجات — أهو للتجار" }, { name: "description", content: "منتجات محلك على أهو." }, { property: "og:title", content: "المنتجات — أهو للتجار" }, { property: "og:description", content: "منتجات محلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  const { data, loading, error, reload } = useStoreData<Product[]>("/store/products");
  const [over, setOver] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [edit, setEdit] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const openForm = (p: Product | null) => { setEdit(p); setOpen(true); };
  const toggle = async (p: Product, v: boolean) => {
    setBusy(p._id); setOver((o) => ({ ...o, [p._id]: v }));
    try { await setProductAvailable(p._id, v); toast.success(v ? "المنتج بقى متاح." : "المنتج بقى مش متاح."); }
    catch (e) { setOver((o) => ({ ...o, [p._id]: !v })); toast.error((e as Error).message); } finally { setBusy(null); }
  };
  const onScan = async () => {
    if (!isNative()) { toast(t("scanOnlyApp")); return; }
    const code = await scanBarcode();
    if (code) toast.success(`${t("scanned")}: ${code}`);
  };
  return (
    <StoreScreen title={t("products")} loading={loading} error={error} onReload={reload}
      action={<div className="flex gap-1"><Button size="icon" className="size-11 bg-brand-accent text-brand-accent-foreground hover:bg-brand-accent/90" aria-label="إضافة منتج" onClick={() => openForm(null)}><Plus /></Button><Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={t("scan")} onClick={onScan}><ScanLine /></Button></div>}>
      <ProductForm product={edit} open={open} onOpenChange={setOpen} onSaved={() => { setOver({}); reload(); }} />
      {!data?.length ? <div className="space-y-3"><Empty text="مفيش منتجات لسه." /><Button className="h-12 w-full" onClick={() => openForm(null)}><Plus /> أضف أول منتج</Button></div> : (
        <div className="space-y-3">
          {data.map((x) => (
            <article key={x._id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
              {(x.image || x.images?.[0]) && <img src={x.image || x.images?.[0]} alt={x.name} className="size-16 rounded-xl object-cover" />}
              <button type="button" className="min-w-0 flex-1 text-start" onClick={() => openForm(x)} aria-label={`تعديل ${x.name}`}>
                <p className="truncate font-bold">{x.name}</p>
                {x.category && <p className="text-xs text-muted-foreground">{x.category}</p>}
                <p className="mt-1 flex items-center gap-1 font-extrabold text-primary">{egp(x.price)} <Pencil className="size-3.5 text-muted-foreground" /></p>
              </button>
              {(() => { const on = over[x._id] ?? x.isAvailable !== false; return (
                <label className="flex flex-col items-center gap-1 text-xs font-bold">
                  <Switch checked={on} disabled={busy === x._id} onCheckedChange={(v) => toggle(x, v)} aria-label={`توفر ${x.name}`} />
                  <span className={on ? "text-primary" : "text-destructive"}>{on ? "متاح" : "مش متاح"}</span>
                </label>); })()}
            </article>
          ))}
        </div>
      )}
    </StoreScreen>
  );
}
