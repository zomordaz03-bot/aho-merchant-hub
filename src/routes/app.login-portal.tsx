import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/login-portal")({
  head: () => ({ meta: [{ title: "تسجيل الدخول — أهو للتجار" }, { name: "description", content: "تسجيل الدخول في تطبيق التجار." }, { property: "og:title", content: "تسجيل الدخول — أهو للتجار" }, { property: "og:description", content: "تسجيل الدخول في تطبيق التجار." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  
  return <PortalView path={APP_CONFIG.portal.login} title={t("login")} />;
}
