import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "./ui/button";
import { useI18n } from "@/lib/i18n";
import { type OrderDetail } from "@/lib/api";
import { canConfirmPickup, confirmPickup, pickupPin } from "@/lib/order-fulfillment";
import { toast } from "sonner";

export function PickupConfirmation({ order, reload }: { order: OrderDetail; reload: () => Promise<unknown> }) {
  const { tx, te } = useI18n();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const attempt = useRef<{ pin: string; key: string } | null>(null);
  if (order.fulfillment !== "pickup") return null;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const normalized = pickupPin(pin);
      if (attempt.current?.pin !== normalized) attempt.current = { pin: normalized, key: crypto.randomUUID() };
      await confirmPickup(order, normalized, attempt.current.key);
      setPin(""); await reload(); toast.success(tx("تم تأكيد استلام العميل للطلب."));
    } catch (error) { toast.error(te(error instanceof Error ? error.message : "تأكيد الاستلام بالكود غير متاح حاليًا.")); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className="space-y-3 border-y border-border py-4">
    <h2 className="font-bold">{tx("استلام من الفرع")}</h2>
    {order.status === "delivered" ? <p>{tx("تم تأكيد استلام العميل للطلب.")}</p> : canConfirmPickup(order) ?
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm" htmlFor="pickup-pin">{tx("كود الاستلام من العميل")}</label>
        <input id="pickup-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/[^0-9٠-٩]/g, "").slice(0, 4))} type="text" inputMode="numeric" autoComplete="off" dir="ltr" maxLength={4} disabled={busy} className="h-12 w-full rounded-lg border border-input bg-background px-3 text-center text-lg" />
        <Button type="submit" disabled={busy || pin.length !== 4} className="h-12 w-full"><Check />{tx("تأكيد تسليم الطلب للعميل")}</Button>
      </form> : <p className="text-sm text-muted-foreground">{tx(order.status === "ready" ? "تأكيد الاستلام بالكود غير متاح حاليًا." : "تأكيد الاستلام متاح بعد تجهيز الطلب.")}</p>}
  </section>;
}