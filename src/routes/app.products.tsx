import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ title: "المنتجات — أهو للتجار" }, { name: "description", content: "المنتجات في تطبيق التجار." }, { property: "og:title", content: "المنتجات — أهو للتجار" }, { property: "og:description", content: "المنتجات في تطبيق التجار." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  
  return <PortalView path={APP_CONFIG.portal.products} title={t("products")} showScan />;
}
