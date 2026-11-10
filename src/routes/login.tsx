import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { setItem } from "@/lib/storage";
import { APP_CONFIG, portalUrl } from "@/config/app";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [
    { title: "تسجيل الدخول — أهو للتجار" }, { name: "description", content: "سجّل دخولك بحساب محلك على أهو." },
    { property: "og:title", content: "تسجيل الدخول — أهو للتجار" }, { property: "og:description", content: "سجّل دخولك بحساب محلك على أهو." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Login,
});

function Login() {
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const loads = useRef(0);

  useEffect(() => { const id = setTimeout(() => setLoading(false), 15000); return () => clearTimeout(id); }, []);

  // First load shows the portal sign-in form; the next navigation inside it means the merchant signed in.
  const onLoad = async () => {
    loads.current += 1;
    setLoading(false);
    if (loads.current >= 2) {
      await setItem("session", "1");
      navigate({ to: "/app/dashboard", replace: true });
    }
  };

  return (
    <main className="flex h-screen flex-col bg-background">
      <section className="bg-brand safe-top relative flex flex-col items-center gap-2 rounded-b-[2rem] px-6 pb-6 pt-3 text-center shadow-brand">
        <div className="flex w-full justify-end">
          <Button variant="ghost" size="sm" className="h-10 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "English" : "العربية"}</Button>
        </div>
        <img src={logo} alt="AHO" className="size-20 rounded-[1.5rem] shadow-xl ring-4 ring-brand-foreground/25" />
        <h1 className="mt-2 text-xl font-extrabold text-brand-foreground">{t("loginTitle")}</h1>
        <p className="max-w-xs text-sm text-brand-foreground/80">{t("loginDesc")}</p>
      </section>
      <div className="relative -mt-4 mx-3 mb-3 flex-1 overflow-hidden rounded-3xl border border-border bg-card shadow-lg safe-bottom">
        {loading && (
          <div className="absolute inset-0 z-10 space-y-3 bg-card p-5" aria-label={t("loading")}>
            <Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-12 w-2/3 rounded-xl" />
          </div>
        )}
        <iframe title={t("login")} src={portalUrl(APP_CONFIG.portal.login)} onLoad={onLoad} className="size-full border-0" allow="clipboard-write" />
      </div>
    </main>
  );
}
