import { Link, useLocation } from "@tanstack/react-router";
import { ClipboardList, Package, LayoutDashboard, Bell, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { getInbox, tap } from "@/lib/native";

export function TabBar() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const load = () => getInbox().then((i) => setUnread(i.filter((x) => !x.read).length));
    load(); window.addEventListener("inbox-changed", load);
    return () => window.removeEventListener("inbox-changed", load);
  }, []);
  const tabs = [
    { to: "/app/orders", label: t("orders"), Icon: ClipboardList },
    { to: "/app/products", label: t("products"), Icon: Package },
    { to: "/app/dashboard", label: t("dashboard"), Icon: LayoutDashboard },
    { to: "/app/notifications", label: t("notifications"), Icon: Bell, badge: unread },
    { to: "/app/settings", label: t("settings"), Icon: Settings },
  ] as const;
  return (
    <nav className="safe-bottom grid shrink-0 grid-cols-5 border-t border-border bg-card" aria-label="التنقل الرئيسي">
      {tabs.map(({ to, label, Icon, ...rest }) => {
        const active = pathname.startsWith(to);
        const badge = "badge" in rest ? rest.badge : 0;
        return (
          <Link key={to} to={to} onClick={() => tap()} className={`relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-center text-xs font-semibold transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
            <span className={`rounded-full px-3 py-1 transition-colors ${active ? "bg-brand-accent text-brand-accent-foreground" : ""}`}><Icon className="size-5" /></span>
            {label}
            {badge > 0 && <span className="absolute top-1.5 start-1/2 ms-2 min-w-5 rounded-full bg-destructive px-1 text-center text-[11px] text-destructive-foreground">{badge > 99 ? "99+" : badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
