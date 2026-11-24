import { useI18n } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { MessagesSquare, Send, PencilLine, Trash2, Replace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { egp } from "@/lib/api";
import { getMessages, proposeChanges, QUICK_MSGS, sendMessage, type ChatMsg, type OrderChange } from "@/lib/merchant-pro";

/** In-order chat with the customer (e.g. "item finished, swap it?"). */
export function OrderChat({ id }: { id: string }) {
  const { tx } = useI18n();
  const [msgs, setMsgs] = useState<ChatMsg[] | null>(null);
  const [off, setOff] = useState(false);
  const [text, setText] = useState("");
  const load = useCallback(() => getMessages(id).then((m) => { setMsgs(m); setOff(false); }).catch(() => setOff(true)), [id]);
  useEffect(() => { void load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]);
  const send = async (t: string) => { try { await sendMessage(id, t); setText(""); await load(); } catch (e) { toast.error((e as Error).message); } };
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-2 flex items-center gap-2 font-bold"><MessagesSquare className="size-5 text-primary" /> {tx("كلّم العميل")}</h2>
      {off ? <p className="text-sm text-muted-foreground">الشات مع العميل هيشتغل أول ما السيرفر يفعّل الخدمة.</p> : <>
        <div className="max-h-56 space-y-2 overflow-y-auto">
          {!msgs?.length ? <p className="text-sm text-muted-foreground">{tx("مفيش رسايل لسه.")}</p> : msgs.map((m) => (
            <p key={m._id} className={`w-fit max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.from === "store" ? "ms-auto bg-primary text-primary-foreground" : "bg-muted"}`}>{m.text}</p>))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1">{QUICK_MSGS.map((q) => <Button key={q} size="sm" variant="outline" className="h-auto whitespace-normal py-1 text-xs" onClick={() => send(q)}>{q}</Button>)}</div>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={tx("اكتب رسالة…")} className="h-11" aria-label={tx("رسالة للعميل")} />
          <Button size="icon" className="size-11 shrink-0" aria-label={tx("ابعت")}><Send className="rtl:rotate-180" /></Button>
        </form>
      </>}
    </section>
  );
}

/** Remove a finished item or offer a substitute; the customer approves on their app. */
export function OrderEdit({ id, items }: { id: string; items: { name: string; quantity: number; price: number }[] }) {
  const { tx } = useI18n();
  const [open, setOpen] = useState(false);
  const [ch, setCh] = useState<Record<number, OrderChange>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (i: number, c: OrderChange | null) => setCh((o) => { const n = { ...o }; if (c) n[i] = c; else delete n[i]; return n; });
  const submit = async () => {
    setBusy(true);
    try { await proposeChanges(id, items, Object.values(ch).map((c) => ({ ...c, ...(c.price !== undefined ? { price: Math.round(c.price * 100) } : {}) }))); setSent(true); setOpen(false); toast.success(tx("التعديل اتبعت للعميل يوافق عليه.")); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-bold"><PencilLine className="size-5 text-primary" /> {tx("تعديل الطلب")}</h2>
        {!open && <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{sent ? tx("تعديل تاني") : tx("صنف خلص؟")}</Button>}</div>
      {sent && !open && <p className="mt-2 text-sm text-primary">{tx("مستنيين موافقة العميل على التعديل.")}</p>}
      {open && <div className="mt-3 space-y-2">
        {items.map((it, i) => { const c = ch[i]; return (
          <div key={i} className="rounded-xl bg-muted/60 p-2">
            <div className="flex items-center gap-2"><span className={`flex-1 text-sm ${c?.action === "remove" ? "line-through opacity-60" : ""}`}>{it.quantity}× {it.name} · {egp(it.price)}</span>
              <Button size="icon" variant={c?.action === "replace" ? "default" : "ghost"} aria-label={tx("بديل")} onClick={() => set(i, c?.action === "replace" ? null : { index: i, action: "replace", name: "", price: it.price / 100 })}><Replace /></Button>
              <Button size="icon" variant={c?.action === "remove" ? "destructive" : "ghost"} aria-label={tx("شيل")} onClick={() => set(i, c?.action === "remove" ? null : { index: i, action: "remove" })}><Trash2 /></Button></div>
            {c?.action === "replace" && <div className="mt-2 grid grid-cols-3 gap-2"><Input className="col-span-2 h-10" placeholder={tx("البديل")} value={c.name} onChange={(e) => set(i, { ...c, name: e.target.value })} aria-label={tx("اسم البديل")} /><Input className="h-10" type="number" value={c.price} onChange={(e) => set(i, { ...c, price: Number(e.target.value) })} aria-label={tx("سعر البديل")} /></div>}
          </div>); })}
        <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => { setOpen(false); setCh({}); }}>{tx("إلغاء")}</Button><Button disabled={busy} onClick={submit}>{tx("ابعت للعميل")}</Button></div>
      </div>}
    </section>
  );
}
