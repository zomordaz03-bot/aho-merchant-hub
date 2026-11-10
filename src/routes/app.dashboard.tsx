import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "لوحة التحكم — أهو للتجار" }, { name: "description", content: "لوحة التحكم في تطبيق التجار." }, { property: "og:title", content: "لوحة التحكم — أهو للتجار" }, { property: "og:description", content: "لوحة التحكم في تطبيق التجار." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  
  return <PortalView path={APP_CONFIG.portal.dashboard} title={t("dashboard")} />;
}
