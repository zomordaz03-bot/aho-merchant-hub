import { PROMOS } from "@/lib/promo-images";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

/** Shared blue header with the AHO logo on a clean white tile, used by sign-in screens. */
export function AuthShell({ title, desc, back, children }: { title: string; desc?: string | undefined; back?: boolean; children: ReactNode }) {
  const { tx } = useI18n();
  const { lang, setLang, t } = useI18n();
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand">
      <img aria-hidden="true" src={PROMOS[1]?.src} alt="" className="pointer-events-none absolute inset-x-0 top-0 h-[55%] w-full object-cover object-[50%_75%] opacity-25 mix-blend-luminosity" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-brand/40 to-brand" />
      <span aria-hidden="true" className="pointer-events-none absolute -end-24 -top-24 size-72 rounded-full bg-brand-foreground/10" />
      <span aria-hidden="true" className="pointer-events-none absolute -start-16 top-40 size-40 rounded-full bg-brand-accent/25 blur-2xl" />
      <span aria-hidden="true" className="pointer-events-none absolute end-8 top-28 size-3 rounded-full bg-brand-accent" />
      <section className="safe-top relative px-6 pb-12 pt-3">
        <div className="flex items-center justify-between">
          {back ? (
            <Button asChild variant="ghost" size="icon" className="size-11 rounded-full bg-brand-foreground/10 text-brand-foreground hover:bg-brand-foreground/20 hover:text-brand-foreground">
              <Link to="/login" aria-label={t("back")}><ArrowRight className={lang === "en" ? "rotate-180" : ""} /></Link>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              {lang === "ar" && <img src={logo} alt="AHO" className="size-11 rounded-2xl bg-card object-cover shadow-warm ring-2 ring-brand-accent" />}
              <span className="text-lg font-extrabold text-brand-foreground"><span dir="ltr">AHO{" "}<span className="text-brand-accent">Partner</span></span></span>
            </div>
          )}
          <Button variant="ghost" size="sm" className="h-9 rounded-full bg-brand-foreground/10 px-4 font-bold text-brand-foreground hover:bg-brand-foreground/20 hover:text-brand-foreground" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "English" : "Arabic"}</Button>
        </div>
        <div className="mt-10 max-w-sm">
          <span className="inline-block rounded-full bg-brand-accent px-3 py-1 text-xs font-extrabold text-brand-accent-foreground">{tx("لوحة التاجر")}</span>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight text-brand-foreground">{title}</h1>
          {desc && <p className="mt-2 text-sm leading-relaxed text-brand-foreground/80">{desc}</p>}
        </div>
      </section>
      <div className="safe-bottom relative flex-1 rounded-t-[2.25rem] bg-card px-5 pb-6 pt-7 shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.35)]">
        <span aria-hidden="true" className="mx-auto -mt-3 mb-5 block h-1.5 w-12 rounded-full bg-brand-accent" />
        <div className="mx-auto max-w-md">{children}</div>
      </div>
    </main>
  );
}
export const inputCls = "mt-1.5 h-12 w-full rounded-2xl border border-input bg-muted/50 px-4 transition-colors focus:border-primary focus:bg-background text-base focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";
