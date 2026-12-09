import { useEffect, useRef, useState } from "react";
import { RefreshCw, WifiOff, ArrowRight, Share2, ScanLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { portalUrl } from "@/config/app";
import { shareText, tap, scanBarcode, isNative } from "@/lib/native";

export function PortalView({ path, title, showScan }: { path: string; title: string; showScan?: boolean }) {
  const { t, lang, tx, te } = useI18n();
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [key, setKey] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const startY = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [scanning, setScanning] = useState(false);
  const scanLock = useRef(false);

  useEffect(() => {
    const check = () => setOffline(!navigator.onLine);
    check();
    window.addEventListener("online", check); window.addEventListener("offline", check);
    return () => { window.removeEventListener("online", check); window.removeEventListener("offline", check); };
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 15000);
    return () => clearTimeout(timer);
  }, [key, path]);

  const reload = () => { void tap(); setOffline(!navigator.onLine); setKey((k) => k + 1); };
  const back = () => { void tap(); try { frame.current?.contentWindow?.history.back(); } catch { history.back(); } };
  const onScan = async () => {
    if (!isNative()) { toast(t("scanOnlyApp")); return; }
    if (scanLock.current) return;
    scanLock.current = true; setScanning(true);
    try {
      const code = await scanBarcode();
      if (code) { await navigator.clipboard?.writeText(code).catch(() => {}); toast.success(`${t("scanned")}: ${code}`); }
      else toast(tx("لم يتم مسح باركود. حاول تاني."));
    } catch (problem) { toast.error(te(problem instanceof Error ? problem.message : "تعذر فتح ماسح الباركود. حاول تاني.")); }
    finally { scanLock.current = false; setScanning(false); }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="safe-top flex items-center gap-1 border-b border-border bg-card px-2 py-2">
        <Button variant="ghost" size="icon" className="size-11" aria-label={t("back")} onClick={back}>
          <ArrowRight className={lang === "en" ? "rotate-180" : ""} />
        </Button>
        <h1 className="flex-1 truncate text-lg font-bold">{title}</h1>
        {showScan && (
          <Button variant="ghost" size="icon" className="size-11" aria-label={t("scan")} aria-busy={scanning} disabled={scanning} onClick={() => void onScan()}><ScanLine /></Button>
        )}
        <Button variant="ghost" size="icon" className="size-11" aria-label={t("share")} onClick={() => shareText(title, portalUrl(path))}><Share2 /></Button>
        <Button variant="ghost" size="icon" className="size-11" aria-label={t("refresh")} onClick={reload}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>
      </header>
      <div
        className="relative flex-1 overflow-hidden"
        onTouchStart={(e) => { startY.current = (e.touches[0]?.clientY ?? 0); }}
        onTouchMove={(e) => { if (startY.current !== null) setPull(Math.max(0, Math.min(90, (e.touches[0]?.clientY ?? 0) - startY.current))); }}
        onTouchEnd={() => { if (pull > 70) reload(); setPull(0); startY.current = null; }}
      >
        {pull > 0 && (
          <div className="absolute inset-x-0 top-0 z-20 flex justify-center pt-2" style={{ transform: `translateY(${pull / 3}px)` }}>
            <div className="rounded-full bg-card p-2 shadow-md"><RefreshCw className="size-5 text-primary" style={{ transform: `rotate(${pull * 4}deg)` }} /></div>
          </div>
        )}
        {offline ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
            <div className="rounded-full bg-muted p-6"><WifiOff className="size-10 text-muted-foreground" /></div>
            <h2 className="text-xl font-bold">{t("offline")}</h2>
            <p className="text-muted-foreground">{t("offlineDesc")}</p>
            <Button size="lg" className="h-12 px-8" onClick={reload}>{t("retry")}</Button>
          </div>
        ) : (
          <>
            {loading && (
              <div className="absolute inset-0 z-10 space-y-3 bg-background p-4" aria-label={t("loading")}>
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-16 w-3/4 rounded-2xl" />
              </div>
            )}
            <iframe
              key={key}
              ref={frame}
              src={portalUrl(path)}
              title={title}
              onLoad={() => setLoading(false)}
              className="h-full w-full border-0 bg-background"
              allow="camera; clipboard-write; geolocation"
            />
          </>
        )}
      </div>
    </div>
  );
}
