import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

/** Shared blue header with the AHO logo on a clean white tile, used by sign-in screens. */
export function AuthShell({ title, desc, back, children }: { title: string; desc?: string | undefined; back?: boolean; children: ReactNode }) {
  const { lang, setLang, t } = useI18n();
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <section className="bg-brand safe-top flex flex-col items-center gap-2 rounded-b-[2rem] px-6 pb-10 pt-3 text-center shadow-brand">
        <div className="flex w-full items-center justify-between">
          {back ? (
            <Button asChild variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground">
              <Link to="/login" aria-label={t("back")}><ArrowRight className={lang === "en" ? "rotate-180" : ""} /></Link>
            </Button>
          ) : <span />}
          <Button variant="ghost" size="sm" className="h-10 font-bold text-brand-accent hover:bg-brand-foreground/10 hover:text-brand-accent" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "English" : "العربية"}</Button>
        </div>
        <div className="overflow-hidden rounded-[1.75rem] shadow-warm ring-4 ring-brand-accent">
          <img src={logo} alt="AHO" className="size-24 object-cover" />
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-brand-foreground">{title}</h1>
        <span className="h-1.5 w-16 rounded-full bg-brand-accent" aria-hidden="true" />
        {desc && <p className="max-w-xs text-sm text-brand-foreground/85">{desc}</p>}
      </section>
      <div className="safe-bottom -mt-6 mx-4 mb-4 rounded-3xl border border-border bg-card p-5 shadow-lg">{children}</div>
    </main>
  );
}
export const inputCls = "mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-base focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";
