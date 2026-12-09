import { Link, useLocation } from "@tanstack/react-router";
import { ClipboardList, Package, LayoutDashboard, Bell, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { getInbox, tap } from "@/lib/native";

export function TabBar() {
  const { t, tx } = useI18n();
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
    <div className="merchant-tabbar-shell shrink-0">
      <nav className="merchant-tabbar mx-auto grid w-full max-w-xl grid-cols-5" aria-label={tx("التنقل الرئيسي")}>
        {tabs.map(({ to, label, Icon, ...rest }) => {
          const active = pathname === to || pathname.startsWith(`${to}/`) || (to === "/app/orders" && pathname.startsWith("/app/order/"));
          const badge = "badge" in rest ? rest.badge : 0;
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              onClick={() => tap()}
              className={`merchant-tab relative flex min-w-0 flex-col items-center justify-center text-center ${active ? "merchant-tab-active" : ""}`}
            >
              <Icon aria-hidden="true" className="merchant-tab-icon size-6 shrink-0" strokeWidth={active ? 2.8 : 2.2} />
              <span className="merchant-tab-label max-w-full">{label}</span>
              {badge > 0 && <span className="merchant-tab-badge absolute rounded-full bg-destructive text-center text-destructive-foreground">{badge > 99 ? "99+" : badge}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
