import { useRouter } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function PageHeader({ title, back }: { title: string; back?: boolean }) {
  const router = useRouter();
  const { t, lang } = useI18n();
  return (
    <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-2 py-2 text-brand-foreground shadow-brand">
      {back && (
        <Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={t("back")} onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/app/settings" }))}>
          <ArrowRight className={lang === "en" ? "rotate-180" : ""} />
        </Button>
      )}
      <h1 className={`flex-1 py-1.5 text-lg font-bold ${back ? "" : "px-3"}`}>{title}</h1>
    </header>
  );
}
