import { PROMOS } from "@/lib/promo-images";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Headphones, MessageCircle, Phone } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { waLink } from "@/lib/merchant-extras";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/AuthShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "نسيت كلمة المرور — AHO Partner" }, { name: "description", content: "لاستعادة كلمة مرور حساب محلك على أهو كلّم الدعم أو الأدمن." },
    { property: "og:title", content: "نسيت كلمة المرور — AHO Partner" }, { property: "og:description", content: "لاستعادة كلمة مرور حساب محلك على أهو كلّم الدعم أو الأدمن." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ...PROMOS.slice(1, 2).flatMap(({ src }) => [{ property: "og:image", content: src }, { name: "twitter:image", content: src }]),
  ] }),
  component: Forgot,
});

function Forgot() {
  const { t } = useI18n();
  // Owner decision: merchants don't reset by code. Support (call or WhatsApp) asks an admin,
  // who sets a new password from the dashboard.
  return (
    <AuthShell back title={t("supportResetTitle")}>
      <div className="space-y-4 text-center">
        <Headphones className="mx-auto size-14 text-primary" />
        <p className="leading-7 text-muted-foreground">{t("supportResetDesc")}</p>
        <Button asChild size="lg" className="h-12 w-full font-bold">
          <a href={`tel:${APP_CONFIG.supportPhone}`}><Phone /> {t("callSupport")} <span dir="ltr">{APP_CONFIG.supportPhone}</span></a>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-12 w-full border-[#25D366] font-bold text-[#128C7E]">
          <a href={waLink(APP_CONFIG.supportWhatsapp, t("supportResetMsg"))} target="_blank" rel="noreferrer"><MessageCircle /> {t("whatsappSupport")}</a>
        </Button>
        <Button asChild variant="link"><Link to="/login">{t("login")}</Link></Button>
      </div>
    </AuthShell>
  );
}
