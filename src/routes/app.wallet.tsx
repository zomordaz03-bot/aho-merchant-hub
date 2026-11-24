import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useStoreData } from "@/hooks/use-store-data";
import { egp } from "@/lib/api";
import type { Wallet } from "@/lib/merchant-extras";

export const Route = createFileRoute("/app/wallet")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "المحفظة — أهو للتجار" }, { name: "description", content: "رصيد محلك والتحويلات." }, { property: "og:title", content: "المحفظة — أهو للتجار" }, { property: "og:description", content: "رصيد محلك والتحويلات." }] }),
  component: Page,
});
function Page() {
  const { tx, lang } = useI18n();
  const w = useStoreData<Wallet>("/store/wallet");
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("المحفظة")} back />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {w.error ? <div className="space-y-3 py-10 text-center"><p role="alert" className="font-semibold">{tx(w.error)}</p><Button onClick={() => w.reload()}>{tx("حاول تاني")}</Button></div>
        : !w.data ? <Skeleton className="h-32 w-full rounded-2xl" /> : <>
          <section className="rounded-2xl bg-brand p-5 text-brand-foreground shadow-brand">
            <p className="text-sm opacity-80">{tx("الرصيد المتاح")}</p>
            <p className="text-3xl font-extrabold">{egp(w.data.balance)}</p>
            <p className="mt-2 text-sm">مبالغ معلّقة: <b className="text-brand-accent">{egp(w.data.pending)}</b></p>
            {w.data.nextPayoutAt && <p className="text-sm">{tx("التسوية الجاية:")}{new Date(w.data.nextPayoutAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</p>}
          </section>
          <h2 className="font-bold">{tx("التحويلات")}</h2>
          {(w.data.payouts ?? []).length === 0 ? <p className="text-muted-foreground">{tx("لسه مفيش تحويلات.")}</p> : w.data.payouts.map((p) => (
            <div key={p._id} className="flex items-center justify-between rounded-2xl border border-border bg-card p-3">
              <div><p className="font-bold">{p.method}</p><p className="text-xs text-muted-foreground">{new Date(p.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</p></div>
              <div className="text-end"><p className="font-extrabold text-primary">{egp(p.amount)}</p><p className="text-xs">{p.status === "paid" ? tx("اتحوّل") : tx("قيد التحويل")}</p></div>
            </div>))}
        </>}
      </div>
    </div>
  );
}
