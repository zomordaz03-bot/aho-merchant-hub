import { createFileRoute } from "@tanstack/react-router";
import { ScanLine, FolderPlus, Plus, Pencil, ChevronUp, ChevronDown, MoonStar, Flame, Sparkle } from "lucide-react";
import { BADGE_AR, move, outUntilTomorrow, saveOrder, setBadges, sortProducts, type Badge, type ProProduct } from "@/lib/merchant-pro";
import { ProductForm } from "@/components/ProductForm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { egp, setProductAvailable, updateProfile, type StoreProfile } from "@/lib/api";
import { addCategory, groupByCategory, mergeCategories } from "@/lib/categories";
import { Input } from "@/components/ui/input";
import { scanBarcode, isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "المنتجات — أهو للتجار" }, { name: "description", content: "منتجات محلك على أهو." }, { property: "og:title", content: "المنتجات — أهو للتجار" }, { property: "og:description", content: "منتجات محلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  const { t } = useI18n();
  const { data, loading, error, reload } = useStoreData<ProProduct[]>("/store/products");
  const [order, setOrder] = useState<string[] | null>(null);
  const list = data ? (order ? order.flatMap((id) => { const p = data.find((item) => item._id === id); return p ? [p] : []; }) : sortProducts(data)) : [];
  const profile = useStoreData<StoreProfile>("/store/profile");
  const categories = mergeCategories(profile.data?.categories, data ?? []);
  const [newCat, setNewCat] = useState("");
  const [catBusy, setCatBusy] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState("");
  const createCategory = async () => {
    setCatBusy(true);
    try { const next = addCategory(categories, newCat); await updateProfile({ categories: next }); await profile.reload(); setNewCat(""); toast.success(tx("القسم اتضاف. ضيف منتجاته دلوقتي.")); }
    catch (e) { toast.error(tx((e as Error).message)); } finally { setCatBusy(false); }
  };
  const [sorting, setSorting] = useState(false);
  const shift = async (i: number, dir: -1 | 1) => {
    if (sorting) return;
    const previous = order;
    const n = move(list.map((p) => p._id), i, dir); setOrder(n); setSorting(true);
    try { await saveOrder(n); } catch { setOrder(previous); toast.error(t("sortFailed")); }
    finally { setSorting(false); }
  };
  const badge = async (p: ProProduct, b: Badge) => { const cur = p.badges ?? []; const next = cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]; try { await setBadges(p._id, next); await reload(); } catch (e) { toast.error(tx((e as Error).message)); } };
  const outToday = async (p: ProProduct) => { setBusy(p._id); try { await outUntilTomorrow(p._id); setOver((o) => ({ ...o, [p._id]: false })); toast.success(`«${p.name}» هيرجع متاح بكرة الصبح.`); } catch (e) { toast.error(tx((e as Error).message)); } finally { setBusy(null); } };
  const [over, setOver] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [edit, setEdit] = useState<ProProduct | null>(null);
  const [open, setOpen] = useState(false);
  const openForm = (p: ProProduct | null, category = "") => { setEdit(p); setDefaultCategory(category); setOpen(true); };
  const toggle = async (p: ProProduct, v: boolean) => {
    setBusy(p._id); setOver((o) => ({ ...o, [p._id]: v }));
    try { await setProductAvailable(p._id, v); toast.success(v ? tx("المنتج بقى متاح.") : tx("المنتج بقى مش متاح.")); }
    catch (e) { setOver((o) => ({ ...o, [p._id]: !v })); toast.error(tx((e as Error).message)); } finally { setBusy(null); }
  };
  const onScan = async () => {
    if (!isNative()) { toast(t("scanOnlyApp")); return; }
    const code = await scanBarcode();
    if (code) toast.success(`${t("scanned")}: ${code}`);
  };
  return (
    <StoreScreen title={t("products")} loading={loading} hasData={data !== null} error={error} onReload={reload}
      action={<div className="flex gap-1"><Button size="icon" className="size-11 bg-brand-accent text-brand-accent-foreground hover:bg-brand-accent/90" aria-label={tx("إضافة منتج")} onClick={() => openForm(null)}><Plus /></Button><Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={t("scan")} onClick={onScan}><ScanLine /></Button></div>}>
      <ProductForm product={edit} open={open} onOpenChange={setOpen} categories={categories} defaultCategory={defaultCategory} onSaved={() => { setOver({}); setOrder(null); reload(); }} />
      <section className="mb-3 space-y-2 rounded-2xl border border-border bg-card p-3"><p className="font-bold">{tx("الأقسام")}</p><div className="flex gap-2"><Input value={newCat} maxLength={40} onChange={(e) => setNewCat(e.target.value)} placeholder={tx("اسم قسم جديد، مثال: سندوتشات")} aria-label={tx("اسم قسم جديد، مثال: سندوتشات")} /><Button className="h-10 shrink-0 font-bold" disabled={catBusy || !newCat.trim() || profile.loading || !!profile.error} onClick={createCategory}><FolderPlus /> {tx("أضف قسم")}</Button></div>{profile.error && <p role="alert" className="text-xs text-destructive">{tx(profile.error)}</p>}</section>
      {!data?.length && !categories.length ? <div className="space-y-3"><Empty text={tx("مفيش منتجات لسه.")} /><Button className="h-12 w-full" onClick={() => openForm(null)}><Plus /> {tx("أضف أول منتج")}</Button></div> : (
        <div className="space-y-5">
          {groupByCategory(categories, list).map((g) => (
          <section key={g.name || "none"} className="space-y-3">
            <div className="flex items-center justify-between gap-2"><h2 className="truncate text-lg font-extrabold">{g.name || tx("بدون قسم")} <span className="text-sm text-muted-foreground">({g.items.length})</span></h2>{g.name && <Button size="sm" variant="outline" className="h-9 shrink-0" onClick={() => openForm(null, g.name)}><Plus /> {tx("أضف منتج")}</Button>}</div>
            {!g.items.length && <p className="rounded-xl bg-muted p-3 text-center text-sm text-muted-foreground">{tx("القسم فاضي. اضغط «أضف منتج».")}</p>}
          {g.items.map((x) => { const i = list.indexOf(x); return (
            <article key={x._id} className="rounded-2xl border border-border bg-card p-3 shadow-sm"><div className="flex items-center gap-3">
              <div className="flex flex-col"><Button variant="ghost" size="icon" type="button" aria-label={tx("لفوق")} disabled={sorting || i === 0} onClick={() => shift(i, -1)}><ChevronUp className="size-5" /></Button><Button variant="ghost" size="icon" type="button" aria-label={tx("لتحت")} disabled={sorting || i === list.length - 1} onClick={() => shift(i, 1)}><ChevronDown className="size-5" /></Button></div>
              {(x.image || x.images?.[0]) && <img src={x.image || x.images?.[0]} alt={x.name} className="size-16 rounded-xl object-cover" />}
              <button type="button" className="min-w-0 flex-1 text-start" onClick={() => openForm(x)} aria-label={`تعديل ${x.name}`}>
                <p className="truncate font-bold">{x.name}</p>
                {!!x.badges?.length && <div className="flex gap-1">{x.badges.map((b) => <span key={b} className="rounded-full bg-brand-accent px-2 text-[10px] font-extrabold text-brand-accent-foreground">{tx(BADGE_AR[b])}</span>)}</div>}
                <p className="mt-1 flex items-center gap-1 font-extrabold text-primary">{egp(x.price)} <Pencil className="size-3.5 text-muted-foreground" /></p>
              </button>
              {(() => { const on = over[x._id] ?? x.isAvailable !== false; return (
                <label className="flex flex-col items-center gap-1 text-xs font-bold">
                  <Switch checked={on} disabled={busy === x._id} onCheckedChange={(v) => toggle(x, v)} aria-label={`توفر ${x.name}`} />
                  <span className={on ? "text-primary" : "text-destructive"}>{on ? tx("متاح") : tx("مش متاح")}</span>
                </label>); })()}
              </div>
              <div className="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
                <Button size="sm" variant={x.badges?.includes("bestseller") ? "default" : "outline"} className="h-8 text-xs" onClick={() => badge(x, "bestseller")}><Flame className="size-3.5" /> {tx("الأكثر مبيعًا")}</Button>
                <Button size="sm" variant={x.badges?.includes("new") ? "default" : "outline"} className="h-8 text-xs" onClick={() => badge(x, "new")}><Sparkle className="size-3.5" /> {tx("جديد")}</Button>
                {(over[x._id] ?? x.isAvailable !== false) ? <Button size="sm" variant="outline" disabled={busy === x._id} className="ms-auto h-8 border-destructive text-xs text-destructive" onClick={() => outToday(x)}><MoonStar className="size-3.5" /> {tx("خلص النهارده")}</Button>
                  : x.availableAt ? <span className="ms-auto self-center text-xs text-muted-foreground">{tx("يرجع")}{new Date(x.availableAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "long" })}</span> : null}
              </div>
            </article>
          ); })}
          </section>
          ))}
        </div>
      )}
    </StoreScreen>
  );
}
