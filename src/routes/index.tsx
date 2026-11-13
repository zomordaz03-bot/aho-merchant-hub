import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import logo from "@/assets/logo.png";
import { getItem } from "@/lib/storage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
    { title: "أهو للتجار — إدارة محلك وطلباتك" },
    { name: "description", content: "تطبيق التجار على منصة أهو: استقبل الطلبات وأدِر منتجاتك من موبايلك." },
    { property: "og:title", content: "أهو للتجار" },
    { property: "og:description", content: "استقبل الطلبات وأدِر منتجاتك من موبايلك." },
  ] }),
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  const { t } = useI18n();
  useEffect(() => {
    const go = async () => {
      import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide()).catch(() => {});
      const [ob, session] = await Promise.all([getItem("onboarded"), getItem("session")]);
      navigate({ to: session ? "/app/dashboard" : ob ? "/login" : "/onboarding", replace: true });
    };
    const id = setTimeout(go, 1300);
    return () => clearTimeout(id);
  }, [navigate]);
  return (
    <main className="bg-brand flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="animate-pop rounded-[2rem] bg-card p-5 shadow-2xl"><img src={logo} alt="AHO" className="size-28" /></div>
      <h1 className="text-3xl font-extrabold text-brand-foreground">أهو للتجار</h1>
      <p className="text-brand-foreground/80">{t("tagline")}</p>
    </main>
  );
}
