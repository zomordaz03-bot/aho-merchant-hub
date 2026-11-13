import { createFileRoute } from "@tanstack/react-router";
import { PortalView } from "@/components/PortalView";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "سياسة الخصوصية — أهو للتجار" }, { name: "description", content: "سياسة الخصوصية لتطبيق أهو للتجار." }, { property: "og:title", content: "سياسة الخصوصية — أهو للتجار" }, { property: "og:description", content: "سياسة الخصوصية لتطبيق أهو للتجار." }] }),
  component: Page,
});

function Page() {
  return <PortalView path={APP_CONFIG.privacyPolicy} title="سياسة الخصوصية" />;
}
