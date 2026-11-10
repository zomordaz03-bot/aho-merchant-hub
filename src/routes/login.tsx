import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Store } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { setItem } from "@/lib/storage";
import { tap } from "@/lib/native";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [
    { title: "تسجيل الدخول — أهو للتجار" }, { name: "description", content: "سجّل دخولك بحساب محلك على أهو." },
    { property: "og:title", content: "تسجيل الدخول — أهو للتجار" }, { property: "og:description", content: "سجّل دخولك بحساب محلك على أهو." },
  ] }),
  component: Login,
});

function Login() {
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const go = async () => {
    void tap();
    await setItem("session", "1");
    navigate({ to: "/app/login-portal", replace: true });
  };
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <section className="bg-brand safe-top flex flex-col items-center gap-4 rounded-b-[2.5rem] px-6 pb-12 pt-10 text-center">
        <div className="flex w-full justify-end">
          <Button variant="ghost" className="h-11 text-secondary-foreground" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "English" : "العربية"}</Button>
        </div>
        <div className="rounded-3xl bg-card p-4 shadow-xl"><img src={logo} alt="AHO" className="size-20" /></div>
        <h1 className="text-2xl font-extrabold text-secondary-foreground">{t("loginTitle")}</h1>
        <p className="max-w-xs text-secondary-foreground/80">{t("loginDesc")}</p>
      </section>
      <div className="safe-bottom mt-auto flex flex-col gap-3 p-6">
        <Button size="lg" className="h-14 text-lg font-bold" onClick={go}>{t("login")}</Button>
        <Button asChild variant="outline" size="lg" className="h-14 text-base font-bold">
          <a href={`${APP_CONFIG.website}/contact/store-registration`} target="_blank" rel="noreferrer"><Store className="size-5" />{t("register")}</a>
        </Button>
      </div>
    </main>
  );
}
