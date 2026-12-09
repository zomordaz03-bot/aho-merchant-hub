import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { checkUpdate } from "@/lib/merchant-pro";
import { APP_CONFIG } from "@/config/app";
import { TabBar } from "@/components/TabBar";
import { Button } from "@/components/ui/button";
import { getItem, setItem } from "@/lib/storage";
import { initPush, isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";
import { startOrderWatch } from "@/lib/order-watch";
import { toast } from "sonner";
import { setResourcesPaused } from "@/lib/store-resource";
import { merchantStartPath } from "@/lib/app-navigation";

export const Route = createFileRoute("/app")({ component: AppLayout });

function AppLayout() {
  const navigate = useNavigate();
  const { t, tx, te, lang } = useI18n();
  const latest = useRef({ t, tx, lang });
  latest.current = { t, tx, lang };
  const [connection, setConnection] = useState("");
  const [ready, setReady] = useState(false);
  const [update, setUpdate] = useState<{ required: boolean; url?: string }>({ required: false });
  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    let removeNative: (() => void) | undefined;
    const appState = (foreground: boolean) => {
      if (!active) return;
      setResourcesPaused(!foreground);
    };
    const visibility = () => { void appState(!document.hidden); };
    const status = (event: Event) => setConnection((event as CustomEvent<string>).detail);
    const sessionCleared = () => { stop?.(); void navigate({ to: "/login", replace: true }); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("order-connection", status);
    window.addEventListener("merchant-session-cleared", sessionCleared);
    if (isNative()) void import("@capacitor/app").then(async ({ App }) => {
      const handle = await App.addListener("appStateChange", ({ isActive }) => { void appState(isActive); });
      if (!active) await handle.remove(); else removeNative = () => { void handle.remove(); };
    });
    void (async () => {
      if (merchantStartPath(await getItem("session")) === "/login") {
        if (active) void navigate({ to: "/login", replace: true });
        return;
      }
      if (!active) return;
      setResourcesPaused(document.hidden);
      setReady(true);
      void checkUpdate().then((u) => active && setUpdate(u));
      const day = new Date().toDateString();
      if (new Date().getHours() >= 22 && (await getItem("dailyReportShown")) !== day) {
        await setItem("dailyReportShown", day);
        toast(latest.current.tx("تقرير النهارده جاهز 📊"), { action: { label: latest.current.tx("شوفه"), onClick: () => navigate({ to: "/app/reports" }) }, duration: 10000 });
      }
      stop = startOrderWatch((list) => toast.success(latest.current.lang === "en" ? `New orders (${list.length})` : `طلب جديد وصل (${list.length})`, { action: { label: latest.current.tx("عرض"), onClick: () => navigate({ to: "/app/orders", search: { order: list[0]?._id } }) }, duration: 10000 }));
      void initPush((order) => navigate({ to: "/app/orders", search: { order } })).catch(() => {});
    })().catch(() => { if (active) void navigate({ to: "/login", replace: true }); });
    return () => { active = false; stop?.(); removeNative?.(); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("order-connection", status); window.removeEventListener("merchant-session-cleared", sessionCleared); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!ready) return <main className="flex h-dvh items-center justify-center bg-background" role="status">{tx("جاري فتح محلك…")}</main>;
  if (update.required) return (
    <main className="bg-brand flex h-dvh flex-col items-center justify-center gap-5 p-8 text-center text-brand-foreground">
      <Download className="size-16 text-brand-accent" />
      <h1 className="text-2xl font-extrabold">{tx("في نسخة جديدة مهمة")}</h1>
      <p className="opacity-85">{tx("لازم تحدّث التطبيق علشان تكمل استقبال الطلبات.")}</p>
      <Button asChild size="lg" className="h-14 bg-brand-accent px-10 font-bold text-brand-accent-foreground hover:bg-brand-accent/90"><a href={update.url || APP_CONFIG.website}>{tx("حدّث دلوقتي")}</a></Button>
    </main>
  );
  return (
    <div className="flex h-dvh flex-col bg-background">
      {connection && <p role="status" className="bg-destructive/10 px-4 py-2 text-sm text-destructive">{te(connection)}</p>}
      <main className="min-h-0 flex-1"><Outlet /></main>
      <TabBar />
    </div>
  );
}
