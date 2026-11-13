import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag, Clock, Wallet, Package, Sparkles, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreScreen } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, STATUS_AR, type Order, type Product } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "لوحة التحكم — أهو للتجار" }, { name: "description", content: "ملخص طلبات ومبيعات محلك." }, { property: "og:title", content: "لوحة التحكم — أهو للتجار" }, { property: "og:description", content: "ملخص طلبات ومبيعات محلك." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  const o = useStoreData<Order[]>("/store/orders");
  const p = useStoreData<Product[]>("/store/products");
  const orders = o.data ?? [];
  const pending = orders.filter((x) => x.status === "pending").length;
  const sales = orders.filter((x) => x.status === "delivered").reduce((s, x) => s + x.total, 0);
  const stats = [
    { icon: ShoppingBag, label: "كل الطلبات", value: orders.length.toLocaleString("ar-EG") },
    { icon: Clock, label: "طلبات جديدة", value: pending.toLocaleString("ar-EG") },
    { icon: Wallet, label: "مبيعات اتسلّمت", value: egp(sales) },
    { icon: Package, label: "المنتجات", value: (p.data?.length ?? 0).toLocaleString("ar-EG") },
  ];
  return (
    <StoreScreen title={t("dashboard")} loading={o.loading || p.loading} error={o.error || p.error} onReload={() => { void o.reload(); void p.reload(); }}>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <s.icon className="size-6 text-primary" />
            <p className="mt-2 text-xl font-extrabold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <Button asChild variant="outline" className="mt-5 h-14 w-full justify-between border-primary/30 bg-accent text-primary"><Link to="/app/insights"><span className="flex items-center gap-2"><Sparkles />تحليل المبيعات بالذكاء الاصطناعي</span><ArrowLeft /></Link></Button>
      <h2 className="mb-2 mt-6 font-bold">آخر الطلبات</h2>
      <div className="space-y-2">
        {orders.slice(0, 5).map((x) => (
          <Link key={x._id} to="/app/orders" search={{ order: x._id }} className="flex items-center justify-between rounded-2xl border border-border bg-card p-3">
            <span className="font-semibold" dir="ltr">{x.orderNumber}</span>
            <span className="text-sm text-muted-foreground">{STATUS_AR[x.status] ?? x.status}</span>
            <span className="font-bold">{egp(x.total)}</span>
          </Link>
        ))}
      </div>
    </StoreScreen>
  );
}
