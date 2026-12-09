import { formatMoney } from "@/lib/interface-language";
import { useI18n } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useStoreData } from "@/hooks/use-store-data";
import { egp } from "@/lib/api";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { requestWithdrawal, WITHDRAW_METHODS, WITHDRAW_METHOD_AR, type Wallet } from "@/lib/merchant-extras";

export const Route = createFileRoute("/app/wallet")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "المحفظة — AHO Partner" }, { name: "description", content: "رصيد محلك والتحويلات." }, { property: "og:title", content: "المحفظة — AHO Partner" }, { property: "og:description", content: "رصيد محلك والتحويلات." }] }),
  component: Page,
});
function Page() {
  const { tx, lang, te } = useI18n();
  const money = (value: number) => formatMoney(value, lang);
  const w = useStoreData<Wallet>("/store/wallet");
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>(WITHDRAW_METHODS[0]);
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async () => {
    if (busy || !w.data) return;
    setErr(""); setBusy(true);
    try {
      await requestWithdrawal(Number(amount.replace(",", ".")), w.data.balance, method, account);
      toast.success(tx("طلب السحب اتبعت. هيتراجع من الإدارة ويتحوّل لك."));
      setOpen(false); setAmount(""); setAccount("");
      void Promise.resolve(w.reload()).catch(() => undefined);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={tx("المحفظة")} back />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {w.error ? <div className="space-y-3 py-10 text-center"><p role="alert" className="font-semibold">{te(w.error)}</p><Button onClick={() => w.reload()}>{tx("حاول تاني")}</Button></div>
        : !w.data ? <Skeleton className="h-32 w-full rounded-2xl" /> : <>
          <section className="rounded-2xl bg-brand p-5 text-brand-foreground shadow-brand">
            <p className="text-sm opacity-80">{tx("الرصيد المتاح")}</p>
            <p className="text-3xl font-extrabold">{money(w.data.balance)}</p>
            <p className="mt-2 text-sm">{tx("مبالغ معلّقة:")} <b className="text-brand-accent">{money(w.data.pending)}</b></p>
            {w.data.nextPayoutAt && <p className="text-sm">{tx("التسوية الجاية:")}{new Date(w.data.nextPayoutAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</p>}
          </section>
          {!open ? <Button className="h-12 w-full text-base font-bold" disabled={w.data.balance <= 0} onClick={() => { setErr(""); setOpen(true); }}>{tx("طلب سحب")}</Button> : (
            <section className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label={tx("طلب سحب")}>
              <h2 className="font-bold">{tx("طلب سحب")}</h2>
              <label className="block space-y-1"><span className="text-sm font-bold">{tx("المبلغ (ج.م)")}</span><Input inputMode="decimal" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12" /></label>
              <button type="button" className="text-sm font-bold text-primary" onClick={() => setAmount(String(w.data!.balance))}>{tx("سحب كل الرصيد")}</button>
              <div className="grid grid-cols-3 gap-2">{WITHDRAW_METHODS.map((m) => <Button key={m} type="button" variant={method === m ? "default" : "outline"} className="h-11 px-1 text-xs" onClick={() => setMethod(m)}>{tx(WITHDRAW_METHOD_AR[m])}</Button>)}</div>
              <label className="block space-y-1"><span className="text-sm font-bold">{method === "bank" ? tx("رقم الحساب أو IBAN") : tx("رقم المحفظة أو حساب إنستاباي")}</span><Input dir="ltr" value={account} onChange={(e) => setAccount(e.target.value)} className="h-12" /></label>
              {err && <p role="alert" className="text-sm font-semibold text-destructive">{te(err)}</p>}
              <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-12" onClick={() => setOpen(false)}>{tx("إلغاء")}</Button><Button className="h-12 font-bold" disabled={busy} onClick={submit}>{busy ? tx("بيبعت...") : tx("إرسال الطلب")}</Button></div>
            </section>)}
          <h2 className="font-bold">{tx("التحويلات")}</h2>
          {(w.data.payouts ?? []).length === 0 ? <p className="text-muted-foreground">{tx("لسه مفيش تحويلات.")}</p> : w.data.payouts.map((p) => (
            <div key={p._id} className="flex items-center justify-between rounded-2xl border border-border bg-card p-3">
              <div><p className="font-bold">{tx(p.method)}</p><p className="text-xs text-muted-foreground">{new Date(p.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</p></div>
              <div className="text-end"><p className="font-extrabold text-primary">{money(p.amount)}</p><p className="text-xs">{p.status === "paid" ? tx("اتحوّل") : p.status === "rejected" ? tx("مرفوض") : tx("قيد المراجعة")}</p></div>
            </div>))}
        </>}
      </div>
    </div>
  );
}
