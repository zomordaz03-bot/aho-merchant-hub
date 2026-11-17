import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import logo from "@/assets/logo.png";
import { APP_CONFIG, portalUrl } from "@/config/app";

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
  useEffect(() => {
    window.location.replace(portalUrl(APP_CONFIG.portal.dashboard));
  }, []);
  return (
    <main className="bg-brand flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="animate-pop rounded-[2rem] bg-card p-5 shadow-2xl"><img src={logo} alt="AHO" className="size-28" /></div>
      <h1 className="text-3xl font-extrabold text-brand-foreground">أهو للتجار</h1>
    </main>
  );
}
