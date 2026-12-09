import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";
import { useI18n } from "@/lib/i18n";
import { MerchantPrivacyEnglish } from "@/components/MerchantPrivacyEnglish";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "سياسة الخصوصية — AHO Partner" }, { name: "description", content: "سياسة الخصوصية لتطبيق AHO Partner." }, { property: "og:title", content: "سياسة الخصوصية — AHO Partner" }, { property: "og:description", content: "سياسة الخصوصية لتطبيق AHO Partner." }] }),
  component: Page,
});

function Page() {
  const { t, tx, lang } = useI18n();
  if (lang === "en") return <MerchantPrivacyEnglish />;
  return <div className="flex h-dvh flex-col"><p className="bg-muted p-4 text-sm">{tx("عرض الخريطة بيشارك موقع المندوب وعنوان اتصال جهازك مع خدمة الخرائط Mapbox.")}</p><main className="min-h-0 flex-1"><PortalView path={APP_CONFIG.privacyPolicy} title={t("privacy")} /></main></div>;
}
