import { RejectOrderDialog } from "@/components/RejectOrderDialog";
import { rejectWithReason } from "@/lib/merchant-pro";
import { createFileRoute, Link } from "@tanstack/react-router";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { useState } from "react";
import { toast } from "sonner";
import { egp, STATUS_AR, orderAction, type Order } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/orders")({
  validateSearch: (s: Record<string, unknown>) => ({ order: typeof s["order"] === "string" ? (s["order"] as string) : undefined }),
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الطلبات — AHO Partner" }, { name: "description", content: "طلبات محلك على أهو." }, { property: "og:title", content: "الطلبات — AHO Partner" }, { property: "og:description", content: "طلبات محلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const { t } = useI18n();
  const { order } = Route.useSearch();
  const { data, loading, error, reload } = useStoreData<Order[]>("/store/orders");
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const act = async (id: string, a: "accept" | "reject") => {
    if (a === "reject") { setRejectId(id); return; }
    setBusy(id);
    try { await orderAction(id, a); toast.success(a === "accept" ? tx("تم قبول الطلب.") : tx("تم رفض الطلب.")); await reload(); }
    catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(null); }
  };
  return (
    <StoreScreen title={t("orders")} loading={loading} hasData={data !== null} error={error} onReload={reload}>
      {!data?.length ? <Empty text={tx("مفيش طلبات لسه.")} /> : (
        <div className="space-y-3">
          {data.map((x) => (
            <article key={x._id} className={`rounded-2xl border bg-card p-4 shadow-sm ${order === x._id ? "border-primary ring-2 ring-primary" : "border-border"}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold" dir="ltr">{x.orderNumber}</span>
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{tx(STATUS_AR[x.status] ?? x.status)}</span>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {x.items?.map((i, n) => <li key={n}>{i.quantity.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} × {i.name}</li>)}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-sm">
                <span>{new Date(x.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US", { dateStyle: "medium", timeStyle: "short" })}</span>
                <span className="text-base font-extrabold text-primary">{egp(x.total, lang)}</span>
              </div>
              <Link to="/app/order/$id" params={{ id: x._id }} className="mt-3 flex h-11 items-center justify-center rounded-xl bg-muted text-sm font-bold text-primary">{tx("التفاصيل وتتبع المندوب")}</Link>
              {x.status === "pending" && (
                <div className="mt-3 flex gap-2">
                  <Button disabled={busy === x._id} onClick={() => act(x._id, "accept")} className="h-11 flex-1 font-bold">{tx("قبول")}</Button>
                  <Button variant="outline" disabled={busy === x._id} onClick={() => act(x._id, "reject")} className="h-11 flex-1 border-destructive font-bold text-destructive">{tx("رفض")}</Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <RejectOrderDialog open={rejectId !== null} onOpenChange={(open) => { if (!open) setRejectId(null); }} busy={busy !== null} onConfirm={async (reason) => {
        if (!rejectId) return; setBusy(rejectId);
        try { await rejectWithReason(rejectId, reason); setRejectId(null); await reload(); toast.success(tx("تم رفض الطلب.")); }
        catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(null); }
      }} />
    </StoreScreen>
  );
}
