import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Fingerprint } from "lucide-react";
import { TabBar } from "@/components/TabBar";
import { Button } from "@/components/ui/button";
import { getItem } from "@/lib/storage";
import { biometricVerify, initPush } from "@/lib/native";
import { useI18n } from "@/lib/i18n";
import { startOrderWatch } from "@/lib/order-watch";
import { toast } from "sonner";
import { merchantStartPath } from "@/lib/app-navigation";

export const Route = createFileRoute("/app")({ component: AppLayout });

function AppLayout() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    void (async () => {
      if (merchantStartPath(await getItem("session")) === "/login") {
        if (active) void navigate({ to: "/login", replace: true });
        return;
      }
      const biometric = await getItem("biometric");
      if (!active) return;
      if (biometric === "1") {
        setLocked(true);
        const unlocked = await biometricVerify(t("unlockDesc"));
        if (!active) return;
        setLocked(!unlocked);
      }
      setReady(true);
      stop = startOrderWatch((list) => toast.success(`طلب جديد وصل (${list.length})`, { action: { label: "عرض", onClick: () => navigate({ to: "/app/orders", search: { order: list[0]?._id } }) }, duration: 10000 }));
      void initPush((order) => navigate({ to: "/app/orders", search: { order } })).catch(() => {});
    })();
    return () => { active = false; stop?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!ready) return <main className="flex h-dvh items-center justify-center bg-background" role="status">جاري فتح محلك…</main>;
  if (locked) return (
    <main className="bg-brand flex h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
      <Fingerprint className="size-20 text-primary" />
      <p className="text-lg text-brand-foreground">{t("unlockDesc")}</p>
      <Button size="lg" className="h-14 px-10 font-bold" onClick={async () => { if (await biometricVerify(t("unlockDesc"))) setLocked(false); }}>{t("unlock")}</Button>
    </main>
  );
  return (
    <div className="flex h-dvh flex-col bg-background">
      <main className="min-h-0 flex-1"><Outlet /></main>
      <TabBar />
    </div>
  );
}
