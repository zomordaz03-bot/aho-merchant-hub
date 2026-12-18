import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Boxes, Loader2, Minus, Plus, ScanLine, TrendingUp } from "lucide-react";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStoreData } from "@/hooks/use-store-data";
import { useI18n } from "@/lib/i18n";
import { formatMoney } from "@/lib/interface-language";
import { egp, type Order } from "@/lib/api";
import { isNative, scanBarcode } from "@/lib/native";
import { refreshResource } from "@/lib/store-resource";
import { DEFAULT_LOW_STOCK, daysLeft, findByCode, isTracked, salesByProduct, saveStock, searchStock, stockState, type StockProduct, type StockState } from "@/lib/inventory";

export const Route = createFileRoute("/app/inventory")({
  head: () => ({ meta: [{ title: "المخزون — AHO Partner" }, { name: "description", content: "كميات المنتجات، الناقص، والمبيعات." }] }),
  component: Page,
});

type Filter = "all" | "low" | "out" | "untracked";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "الكل" }, { value: "low", label: "قرب يخلص" }, { value: "out", label: "خلصان" }, { value: "untracked", label: "مش متسجّل له كمية" },
];
const BADGE: Record<StockState, { label: string; cls: string }> = {
  ok: { label: "متوفر", cls: "bg-emerald-100 text-emerald-800" },
  low: { label: "قرب يخلص", cls: "bg-amber-100 text-amber-900" },
  out: { label: "خلصان", cls: "bg-red-100 text-red-800" },
  untracked: { label: "من غير كمية", cls: "bg-muted text-muted-foreground" },
};
const PERIODS = [{ days: 1, label: "النهارده" }, { days: 7, label: "آخر ٧ أيام" }, { days: 30, label: "آخر ٣٠ يوم" }];

function Page() {
  const { tx, te, lang } = useI18n();
  const num = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
  const products = useStoreData<StockProduct[]>("/store/products");
  const orders = useStoreData<Order[]>("/store/orders");
  const [tab, setTab] = useState<"stock" | "sales">("stock");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [period, setPeriod] = useState(7);
  const [edit, setEdit] = useState<StockProduct | null>(null);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const scanLock = useRef(false);

  const list = useMemo(() => products.data ?? [], [products.data]);
  const sold = useMemo(() => salesByProduct(orders.data ?? [], period), [orders.data, period]);
  const sold30 = useMemo(() => new Map(salesByProduct(orders.data ?? [], 30).map((l) => [l.name, l.qty])), [orders.data]);
  const counts = useMemo(() => ({ out: list.filter((p) => stockState(p) === "out").length, low: list.filter((p) => stockState(p) === "low").length }), [list]);
  const shown = useMemo(() => searchStock(list, query).filter((p) => filter === "all" || stockState(p) === filter), [list, query, filter]);

  const onScan = async () => {
    if (!isNative()) { toast(tx("مسح الكود متاح في تطبيق الموبايل. اكتب الكود في البحث.")); return; }
    if (scanLock.current) return;
    scanLock.current = true; setScanning(true);
    try {
      const code = await scanBarcode();
      if (!code) { toast(tx("لم يتم مسح باركود. حاول تاني.")); return; }
      openByCode(code);
    } catch (problem) { toast.error(te(problem instanceof Error ? problem.message : "تعذر فتح ماسح الباركود. حاول تاني.")); }
    finally { scanLock.current = false; setScanning(false); }
  };
  const openByCode = (code: string) => {
    const hit = findByCode(list, code);
    if (hit) { setEdit(hit); return; }
    // Unknown code: pick the product to link it to.
    setLinkCode(code); setQuery(""); setTab("stock");
    toast(tx("الكود ده مش مربوط بمنتج. اختار المنتج عشان تربطه."));
  };

  return (
    <StoreScreen back title={tx("المخزون")} loading={products.loading} hasData={products.data !== null} error={products.error} onReload={products.reload}
      action={<Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={tx("امسح كود المنتج")} disabled={scanning} aria-busy={scanning} onClick={() => void onScan()}>{scanning ? <Loader2 className="animate-spin" /> : <ScanLine />}</Button>}>
      <StockEditor product={edit} code={linkCode} onClose={() => { setEdit(null); setLinkCode(null); }} sold30={edit ? sold30.get(edit.name) ?? 0 : 0} />
      <div className="mb-3 grid grid-cols-2 gap-2" role="tablist">
        <Button role="tab" aria-selected={tab === "stock"} variant={tab === "stock" ? "default" : "outline"} className="h-11 font-bold" onClick={() => setTab("stock")}><Boxes /> {tx("الكميات")}</Button>
        <Button role="tab" aria-selected={tab === "sales"} variant={tab === "sales" ? "default" : "outline"} className="h-11 font-bold" onClick={() => setTab("sales")}><TrendingUp /> {tx("المبيعات")}</Button>
      </div>

      {tab === "stock" ? (<>
        {linkCode && <div role="status" className="mb-3 rounded-xl border border-brand/40 bg-brand/5 p-3 text-sm">{tx("اختار المنتج اللي هيتربط بالكود")} <b dir="ltr">{linkCode}</b> <Button size="sm" variant="ghost" onClick={() => setLinkCode(null)}>{tx("إلغاء")}</Button></div>}
        <div className="mb-3 grid grid-cols-2 gap-2">
          <button className="rounded-2xl border border-border bg-card p-3 text-start" onClick={() => setFilter("out")}><p className="text-xs text-muted-foreground">{tx("خلصان")}</p><p className="text-2xl font-extrabold text-red-700">{num(counts.out)}</p></button>
          <button className="rounded-2xl border border-border bg-card p-3 text-start" onClick={() => setFilter("low")}><p className="text-xs text-muted-foreground">{tx("قرب يخلص")}</p><p className="text-2xl font-extrabold text-amber-700">{num(counts.low)}</p></button>
        </div>
        <Input type="search" value={query} maxLength={64} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && query.trim()) { const hit = findByCode(list, query); if (hit) setEdit(hit); } }} placeholder={tx("ابحث بالاسم أو اكتب الكود")} aria-label={tx("ابحث بالاسم أو اكتب الكود")} className="mb-2 h-11" />
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">{FILTERS.map((f) => <Button key={f.value} size="sm" variant={filter === f.value ? "default" : "outline"} className="shrink-0 rounded-full" onClick={() => setFilter(f.value)}>{tx(f.label)}</Button>)}</div>
        {!shown.length ? <Empty text={tx(list.length ? "مفيش منتجات بالشكل ده." : "ضيف منتجاتك الأول من صفحة المنتجات.")} /> : (
          <ul className="space-y-2">{shown.map((p) => {
            const state = stockState(p); const left = isTracked(p) ? daysLeft(p.stockQty as number, sold30.get(p.name) ?? 0, 30) : null;
            return (
              <li key={p._id}><button className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-start" onClick={() => setEdit(p)}>
                {p.image ? <img src={p.image} alt="" className="size-12 rounded-xl object-cover" /> : <div className="size-12 rounded-xl bg-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{egp(p.price)}{p.barcode ? <> · <span dir="ltr">{p.barcode}</span></> : null}</p>
                  {left !== null && state !== "out" && <p className="text-xs text-muted-foreground">{tx("يخلص خلال حوالي")} {num(left)} {tx("يوم")}</p>}
                </div>
                <div className="text-end">
                  <p className="text-xl font-extrabold">{isTracked(p) ? num(p.stockQty as number) : "—"}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${BADGE[state].cls}`}>{tx(BADGE[state].label)}</span>
                </div>
              </button></li>);
          })}</ul>)}
      </>) : (<>
        <div className="mb-3 flex gap-2">{PERIODS.map((p) => <Button key={p.days} size="sm" variant={period === p.days ? "default" : "outline"} className="rounded-full" onClick={() => setPeriod(p.days)}>{tx(p.label)}</Button>)}</div>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-brand p-3 text-brand-foreground"><p className="text-xs opacity-80">{tx("قطع اتباعت")}</p><p className="text-2xl font-extrabold">{num(sold.reduce((a, l) => a + l.qty, 0))}</p></div>
          <div className="rounded-2xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">{tx("قيمة المبيعات")}</p><p className="text-2xl font-extrabold">{formatMoney(sold.reduce((a, l) => a + l.revenue, 0), lang)}</p></div>
        </div>
        <p className="mb-2 text-xs text-muted-foreground">{tx("من الطلبات اللي اتسلّمت بس.")}</p>
        {orders.loading ? <Empty text={tx("جاري التحميل...")} /> : !sold.length ? <Empty text={tx("مفيش مبيعات في الفترة دي.")} /> : (
          <ul className="space-y-2">{sold.map((l) => <li key={l.name} className="flex items-center justify-between rounded-xl border border-border bg-card p-3"><span className="truncate font-bold">{l.name}</span><span className="text-end"><b>{num(l.qty)}</b> <span className="text-xs text-muted-foreground">· {formatMoney(l.revenue, lang)}</span></span></li>)}</ul>)}
      </>)}
    </StoreScreen>
  );
}

function StockEditor({ product, code, onClose, sold30 }: { product: StockProduct | null; code: string | null; onClose: () => void; sold30: number }) {
  const { tx, te, lang } = useI18n();
  const num = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
  const [qty, setQty] = useState("");
  const [low, setLow] = useState("");
  const [barcode, setBarcode] = useState("");
  const [received, setReceived] = useState("");
  const [busy, setBusy] = useState(false);
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (product && openedFor !== product._id) {
    setOpenedFor(product._id);
    setQty(isTracked(product) ? String(product.stockQty) : "");
    setLow(String(product.lowStockAt ?? DEFAULT_LOW_STOCK));
    setBarcode(code ?? product.barcode ?? "");
    setReceived("");
  }
  if (!product && openedFor) setOpenedFor(null);
  const current = Number.parseInt(qty || "0", 10) || 0;
  const step = (d: number) => setQty(String(Math.max(0, current + d)));
  const save = async () => {
    if (!product || busy) return;
    setBusy(true);
    try {
      const add = Number.parseInt(received || "0", 10) || 0;
      await saveStock(product._id, { stockQty: current + add, lowStockAt: Number.parseInt(low || "0", 10) || 0, barcode });
      await refreshResource("/store/products");
      toast.success(tx("المخزون اتحفظ."));
      onClose();
    } catch (e) { toast.error(te((e as Error).message)); }
    finally { setBusy(false); }
  };
  const scan = async () => {
    try { const c = await scanBarcode(); if (c) setBarcode(c); } catch (e) { toast.error(te((e as Error).message)); }
  };
  return (
    <Dialog open={!!product} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{product?.name}</DialogTitle></DialogHeader>
        <label className="text-sm font-bold">{tx("الكمية الموجودة دلوقتي")}</label>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" className="size-12" aria-label={tx("قلّل")} onClick={() => step(-1)}><Minus /></Button>
          <Input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 6))} className="h-12 text-center text-xl font-extrabold" aria-label={tx("الكمية الموجودة دلوقتي")} placeholder="0" />
          <Button size="icon" variant="outline" className="size-12" aria-label={tx("زوّد")} onClick={() => step(1)}><Plus /></Button>
        </div>
        <label className="text-sm font-bold">{tx("استلمت بضاعة جديدة (هتتضاف)")}</label>
        <Input inputMode="numeric" value={received} onChange={(e) => setReceived(e.target.value.replace(/\D/g, "").slice(0, 6))} className="h-11" placeholder="0" aria-label={tx("استلمت بضاعة جديدة (هتتضاف)")} />
        <label className="text-sm font-bold">{tx("نبّهني لما الكمية توصل لـ")}</label>
        <Input inputMode="numeric" value={low} onChange={(e) => setLow(e.target.value.replace(/\D/g, "").slice(0, 5))} className="h-11" aria-label={tx("نبّهني لما الكمية توصل لـ")} />
        <label className="text-sm font-bold">{tx("كود المنتج (باركود / QR)")}</label>
        <div className="flex gap-2">
          <Input dir="ltr" value={barcode} maxLength={64} onChange={(e) => setBarcode(e.target.value)} className="h-11" placeholder="6221234567890" aria-label={tx("كود المنتج (باركود / QR)")} />
          {isNative() && <Button variant="outline" size="icon" className="size-11 shrink-0" aria-label={tx("امسح كود المنتج")} onClick={() => void scan()}><ScanLine /></Button>}
        </div>
        {sold30 > 0 && <p className="text-xs text-muted-foreground">{tx("اتباع منه في آخر ٣٠ يوم:")} {num(sold30)}</p>}
        <Button className="h-12 font-bold" disabled={busy} onClick={() => void save()}>{busy ? <Loader2 className="animate-spin" /> : null} {tx("حفظ")}</Button>
      </DialogContent>
    </Dialog>
  );
}
