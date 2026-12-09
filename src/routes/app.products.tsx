import { formatMoney } from "@/lib/interface-language";
import { createFileRoute } from "@tanstack/react-router";
import { ScanLine, Loader2, FolderPlus, Plus, Pencil, ChevronUp, ChevronDown, MoonStar, Flame, Sparkle } from "lucide-react";
import { BADGE_AR, move, outUntilTomorrow, saveOrder, setBadges, sortProducts, type Badge, type ProProduct } from "@/lib/merchant-pro";
import { ProductForm } from "@/components/ProductForm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { egp } from "@/lib/api";
import { changeProductAvailability, filterAvailability, type AvailabilityFilter } from "@/lib/availability";
import { groupByCategory, mergeCategories } from "@/lib/categories";
import { type StoreCategory } from "@/lib/category-records";
import { createStoreCategory } from "@/lib/merchant-catalog";
import { Input } from "@/components/ui/input";
import { scanBarcode, isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "المنتجات — AHO Partner" }, { name: "description", content: "منتجات محلك على أهو." }, { property: "og:title", content: "المنتجات — AHO Partner" }, { property: "og:description", content: "منتجات محلك على أهو." }] }),
  validateSearch: (search: Record<string, unknown>): { q?: string | undefined; show?: AvailabilityFilter | undefined } => ({
    q: typeof search["q"] === "string" ? search["q"].slice(0, 60) : undefined,
    show: search["show"] === "available" || search["show"] === "unavailable" ? search["show"] : undefined,
  }),
  component: Page,
});
const FILTERS: { value: AvailabilityFilter; label: string }[] = [{ value: "all", label: "كل الأصناف" }, { value: "available", label: "الأصناف المتاحة" }, { value: "unavailable", label: "الأصناف غير المتاحة" }];
function Page() {
  const { tx, lang, te } = useI18n();
  const money = (value: number) => formatMoney(value, lang);
  const { t } = useI18n();
  const { data, loading, error, reload } = useStoreData<ProProduct[]>("/store/products");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const query = search.q ?? "";
  const show = search.show ?? "all";
  const setSearch = (next: { q?: string | undefined; show?: AvailabilityFilter | undefined }) => void navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, ...next }) });
  const pending = useRef(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const list = data ? (order ? order.flatMap((id) => { const p = data.find((item) => item._id === id); return p ? [p] : []; }) : sortProducts(data)) : [];
  const categoryResource = useStoreData<StoreCategory[]>("/store/categories");
  const refreshProducts = async () => { await Promise.all([reload(), categoryResource.reload()]); };
  const [scanning, setScanning] = useState(false);
  const scanLock = useRef(false);
  const categoryRecords = categoryResource.data ?? [];
  const categories = mergeCategories(categoryRecords.map((c) => c.name), data ?? []);
  const [newCat, setNewCat] = useState("");
  const [catBusy, setCatBusy] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState("");
  const createCategory = async () => {
    setCatBusy(true);
    try { await createStoreCategory(categoryRecords, newCat); await categoryResource.reload(); setNewCat(""); toast.success(tx("القسم اتضاف. ضيف منتجاته دلوقتي.")); }
    catch (e) { toast.error(te((e as Error).message)); } finally { setCatBusy(false); }
  };
  const [sorting, setSorting] = useState(false);
  const shift = async (i: number, dir: -1 | 1) => {
    if (sorting) return;
    const previous = order;
    const n = move(list.map((p) => p._id), i, dir); setOrder(n); setSorting(true);
    try { await saveOrder(n); } catch { setOrder(previous); toast.error(t("sortFailed")); }
    finally { setSorting(false); }
  };
  const badge = async (p: ProProduct, b: Badge) => { const cur = p.badges ?? []; const next = cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]; try { await setBadges(p._id, next); await reload(); } catch (e) { toast.error(te((e as Error).message)); } };
  const outToday = async (p: ProProduct) => { if (pending.current) return; pending.current = true; setBusy(p._id); try { await outUntilTomorrow(p._id); setOver((o) => ({ ...o, [p._id]: false })); toast.success(lang === "en" ? `“${p.name}” will be available tomorrow morning.` : `«${p.name}» هيرجع متاح بكرة الصبح.`); await reload(); } catch (e) { toast.error(te((e as Error).message)); } finally { pending.current = false; setBusy(null); } };
  const [over, setOver] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [edit, setEdit] = useState<ProProduct | null>(null);
  const [open, setOpen] = useState(false);
  const openForm = (p: ProProduct | null, category = "") => { if (!categoryResource.data || categoryResource.error) { toast.error(tx("تعذر تحميل الأقسام. حاول تاني.")); return; } setEdit(p); setDefaultCategory(category); setOpen(true); };
  const toggle = async (p: ProProduct, v: boolean) => {
    if (pending.current) return;
    pending.current = true; setBusy(p._id); setOver((o) => ({ ...o, [p._id]: v }));
    try { await changeProductAvailability(p._id, v); await reload(); setOver((o) => { const n = { ...o }; delete n[p._id]; return n; }); toast.success(v ? tx("المنتج بقى متاح.") : tx("المنتج بقى مش متاح.")); }
    catch (e) { setOver((o) => ({ ...o, [p._id]: !v })); await reload(); toast.error(te((e as Error).message)); } finally { pending.current = false; setBusy(null); }
  };
  const onScan = async () => {
    if (!isNative()) { toast(t("scanOnlyApp")); return; }
    if (scanLock.current) return;
    scanLock.current = true; setScanning(true);
    try {
      const code = await scanBarcode();
      if (code) toast.success(`${t("scanned")}: ${code}`);
      else toast(tx("لم يتم مسح باركود. حاول تاني."));
    } catch (problem) { toast.error(te(problem instanceof Error ? problem.message : "تعذر فتح ماسح الباركود. حاول تاني.")); }
    finally { scanLock.current = false; setScanning(false); }
  };
  return (
    <StoreScreen title={t("products")} loading={loading} hasData={data !== null} error={error} onReload={refreshProducts}
      action={<div className="flex gap-1"><Button size="icon" className="size-11 bg-brand-accent text-brand-accent-foreground hover:bg-brand-accent/90" aria-label={tx("إضافة منتج")} onClick={() => openForm(null)}><Plus /></Button><Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={t("scan")} disabled={scanning} aria-busy={scanning} onClick={() => void onScan()}>{scanning ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <ScanLine />}</Button></div>}>
      <ProductForm product={edit} open={open} onOpenChange={setOpen} categories={categoryRecords} defaultCategory={defaultCategory} onSaved={() => { setOver({}); setOrder(null); reload(); }} />
      <section className="mb-3 space-y-2 border-b border-border py-3"><p className="font-bold">{tx("الأقسام")}</p><div className="flex gap-2"><Input value={newCat} maxLength={40} onChange={(e) => setNewCat(e.target.value)} placeholder={tx("اسم قسم جديد، مثال: سندوتشات")} aria-label={tx("اسم قسم جديد، مثال: سندوتشات")} /><Button className="h-10 shrink-0 font-bold" disabled={catBusy || !newCat.trim() || categoryResource.loading || !!categoryResource.error || !categoryResource.data} onClick={createCategory}><FolderPlus /> {tx("أضف قسم")}</Button></div>{categoryResource.error && <div role="alert" className="text-xs text-destructive">{te(categoryResource.error)} <Button variant="outline" size="sm" onClick={() => categoryResource.reload()}>{tx("إعادة المحاولة")}</Button></div>}</section>
      {!!data?.length && <section className="mb-4 space-y-2">
        <Input type="search" value={query} maxLength={60} onChange={(e) => setSearch({ q: e.target.value || undefined })} placeholder={tx("بحث باسم المنتج")} aria-label={tx("بحث باسم المنتج")} />
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">{FILTERS.map((f) => <Button key={f.value} type="button" size="sm" variant={show === f.value ? "default" : "ghost"} aria-pressed={show === f.value} className="h-9 min-w-0 px-1 text-xs" onClick={() => setSearch({ show: f.value === "all" ? undefined : f.value })}>{tx(f.label)}</Button>)}</div>
      </section>}
      {!data?.length && !categories.length ? <div className="space-y-3"><Empty text={tx("مفيش منتجات لسه.")} /><Button className="h-12 w-full" onClick={() => openForm(null)}><Plus /> {tx("أضف أول منتج")}</Button></div> : (
        <div className="space-y-5">
          {(() => { const filtering = !!query.trim() || show !== "all"; const visible = filterAvailability(list.map((x) => ({ ...x, isAvailable: over[x._id] ?? x.isAvailable !== false })), query, show).flatMap((x) => list.filter((item) => item._id === x._id)); const groups = groupByCategory(categories, visible).filter((g) => !filtering || g.items.length); return groups.length ? groups.map((g) => (
          <section key={g.name || "none"} className="space-y-3">
            <div className="flex items-center justify-between gap-2"><h2 className="truncate text-lg font-extrabold">{g.name || tx("بدون قسم")} <span className="text-sm text-muted-foreground">({g.items.length})</span></h2>{g.name && <Button size="sm" variant="outline" className="h-9 shrink-0" onClick={() => openForm(null, g.name)}><Plus /> {tx("أضف منتج")}</Button>}</div>
            {!g.items.length && <p className="rounded-xl bg-muted p-3 text-center text-sm text-muted-foreground">{tx("القسم فاضي. اضغط «أضف منتج».")}</p>}
          {g.items.map((x) => { const i = list.indexOf(x); return (
            <article key={x._id} className={`rounded-2xl border p-3 shadow-sm ${(over[x._id] ?? x.isAvailable !== false) ? "border-border bg-card" : "border-destructive/40 bg-muted/60"}`}><div className="flex items-center gap-3">
              <div className="flex flex-col"><Button variant="ghost" size="icon" type="button" aria-label={tx("لفوق")} disabled={sorting || i === 0} onClick={() => shift(i, -1)}><ChevronUp className="size-5" /></Button><Button variant="ghost" size="icon" type="button" aria-label={tx("لتحت")} disabled={sorting || i === list.length - 1} onClick={() => shift(i, 1)}><ChevronDown className="size-5" /></Button></div>
              {(x.image || x.images?.[0]) && <img src={x.image || x.images?.[0]} alt={x.name} className="size-16 rounded-xl object-cover" />}
              <button type="button" className="min-w-0 flex-1 text-start" onClick={() => openForm(x)} aria-label={`${tx("تعديل")} ${x.name}`}>
                <p className="truncate font-bold">{x.name}</p>
                {!!x.badges?.length && <div className="flex gap-1">{x.badges.map((b) => <span key={b} className="rounded-full bg-brand-accent px-2 text-[10px] font-extrabold text-brand-accent-foreground">{tx(BADGE_AR[b])}</span>)}</div>}
                <p className="mt-1 flex items-center gap-1 font-extrabold text-primary">{money(x.price)} <Pencil className="size-3.5 text-muted-foreground" /></p>
              </button>
              {(() => { const on = over[x._id] ?? x.isAvailable !== false; return (
                <label className="flex flex-col items-center gap-1 text-xs font-bold">
                  <Switch checked={on} disabled={busy === x._id} onCheckedChange={(v) => toggle(x, v)} aria-label={`${tx("توفر")} ${x.name}`} />
                  <span className={on ? "text-primary" : "text-destructive"}>{on ? tx("متاح") : tx("مش متاح")}</span>
                </label>); })()}
              </div>
              <div className="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
                <Button size="sm" variant={x.badges?.includes("bestseller") ? "default" : "outline"} className="h-8 text-xs" onClick={() => badge(x, "bestseller")}><Flame className="size-3.5" /> {tx("الأكثر مبيعًا")}</Button>
                <Button size="sm" variant={x.badges?.includes("new") ? "default" : "outline"} className="h-8 text-xs" onClick={() => badge(x, "new")}><Sparkle className="size-3.5" /> {tx("جديد")}</Button>
                {(over[x._id] ?? x.isAvailable !== false) ? <Button size="sm" variant="outline" disabled={busy === x._id} className="ms-auto h-8 border-destructive text-xs text-destructive" onClick={() => outToday(x)}><MoonStar className="size-3.5" /> {tx("خلص النهارده")}</Button>
                  : x.availableAt ? <span className="ms-auto self-center text-xs text-muted-foreground">{tx("يرجع")}{new Date(x.availableAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "long" })}</span> : <span className="ms-auto self-center text-xs font-bold text-destructive">{tx("إعادة التفعيل يدويًا")}</span>}
              </div>
            </article>
          ); })}
          </section>
          )) : <Empty text={tx("مفيش أصناف مطابقة")} />; })()}
        </div>
      )}
    </StoreScreen>
  );
}
