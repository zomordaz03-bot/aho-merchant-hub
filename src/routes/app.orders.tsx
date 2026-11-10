import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/orders")({
  validateSearch: (s: Record<string, unknown>) => ({ order: typeof s["order"] === "string" ? (s["order"] as string) : undefined }),
  head: () => ({ meta: [{ title: "الطلبات — أهو للتجار" }, { name: "description", content: "الطلبات في تطبيق التجار." }, { property: "og:title", content: "الطلبات — أهو للتجار" }, { property: "og:description", content: "الطلبات في تطبيق التجار." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  const { order } = Route.useSearch();
  return <PortalView path={order ? `${APP_CONFIG.portal.orders}/${order}` : APP_CONFIG.portal.orders} title={t("orders")} />;
}
