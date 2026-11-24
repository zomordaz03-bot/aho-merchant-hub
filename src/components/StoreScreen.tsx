import type { ReactNode } from "react";
import { ArrowRight, RefreshCw, CircleAlert } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { Skeleton } from "@/components/ui/skeleton";

export function StoreScreen({ title, loading, error, onReload, action, children, back, hasData }: { title: string; loading: boolean; error: string; onReload: () => void; action?: ReactNode; children: ReactNode; back?: boolean; hasData?: boolean }) {
  const { tx } = useI18n();
  const router = useRouter();
  const { t } = useI18n();
  return (
    <div className="flex h-full flex-col">
      <header className="safe-top flex items-center gap-1 border-b-4 border-brand-accent bg-brand px-4 py-2 text-brand-foreground shadow-brand">
        {back && <Button variant="ghost" size="icon" aria-label={tx("رجوع")} className="-ms-2 size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/app/settings" }))}><ArrowRight className="ltr:rotate-180" /></Button>}
        <h1 className="flex-1 truncate py-2 text-lg font-bold">{title}</h1>
        {action}
        <Button variant="ghost" size="icon" className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground" aria-label={tx("تحديث")} onClick={onReload}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {error && hasData && <p role="alert" className="mb-3 bg-muted p-3 text-sm">{error} <Button variant="link" onClick={onReload}>{t("retry")}</Button></p>}
        {error && !hasData ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="rounded-full bg-muted p-6"><CircleAlert className="size-10 text-muted-foreground" /></div>
            <p className="font-semibold">{error}</p>
            <Button size="lg" className="h-12 px-8" onClick={onReload}>{t("retry")}</Button>
          </div>
        ) : loading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>
        ) : children}
      </div>
    </div>
  );
}
export function Empty({ text }: { text: string }) { return <p className="py-16 text-center text-muted-foreground">{text}</p>; }
