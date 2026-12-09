import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { getInbox, saveInbox, type InboxItem } from "@/lib/native";

export const Route = createFileRoute("/app/notifications")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الإشعارات — AHO Partner" }, { name: "description", content: "إشعارات الطلبات الجديدة." }, { property: "og:title", content: "الإشعارات — AHO Partner" }, { property: "og:description", content: "إشعارات الطلبات الجديدة." }] }),
  component: Notifications,
});

function Notifications() {
  const { t, tx, te, lang } = useI18n();
  const navigate = useNavigate();
  const [items, setItems] = useState<InboxItem[]>([]);
  useEffect(() => {
    const load = () => getInbox().then(setItems);
    load(); window.addEventListener("inbox-changed", load);
    return () => window.removeEventListener("inbox-changed", load);
  }, []);
  const open = async (it: InboxItem) => {
    await saveInbox(items.map((x) => (x.id === it.id ? { ...x, read: true } : x)));
    if (it.orderId) navigate({ to: "/app/orders", search: { order: it.orderId } });
  };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("notifications")} />
      {items.some((x) => !x.read) && (
        <div className="flex justify-end px-3 pt-2"><Button variant="ghost" className="h-11" onClick={() => saveInbox(items.map((x) => ({ ...x, read: true })))}>{t("markAll")}</Button></div>
      )}
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="rounded-full bg-muted p-6"><BellOff className="size-10 text-muted-foreground" /></div>
          <h2 className="text-xl font-bold">{t("noNotif")}</h2>
          <p className="text-muted-foreground">{t("noNotifDesc")}</p>
        </div>
      ) : (
        <ul className="flex-1 space-y-2 overflow-y-auto p-3">
          {items.map((it) => (
            <li key={it.id}>
              <button onClick={() => open(it)} className={`flex w-full items-start gap-3 rounded-2xl border border-border p-4 text-start ${it.read ? "bg-card" : "bg-accent"}`}>
                <Bell className="mt-1 size-5 shrink-0 text-primary" />
                <span className="flex-1">
                  <span className="block font-bold">{it.orderId && lang === "en" ? "Order notification" : tx(it.title)}</span>
                  <span className="block text-sm text-muted-foreground">{it.orderId && lang === "en" && it.body.startsWith("طلب رقم ") ? `Order ${it.body.slice(8)}` : (lang === "en" && /[\u0600-\u06ff]/.test(it.body) ? "Open the order to view its latest update." : tx(it.body))}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{new Date(it.date).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</span>
                </span>
                {!it.read && <span className="mt-2 size-2.5 rounded-full bg-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
