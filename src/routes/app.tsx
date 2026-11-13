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

export const Route = createFileRoute("/app")({ component: AppLayout });

function AppLayout() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    getItem("session").then((s) => { if (!s) navigate({ to: "/login", replace: true }); });
    getItem("biometric").then(async (b) => {
      if (b === "1") { setLocked(true); if (await biometricVerify(t("unlockDesc"))) setLocked(false); }
    });
    const stop = startOrderWatch((list) => toast.success(`طلب جديد وصل (${list.length})`, { action: { label: "عرض", onClick: () => navigate({ to: "/app/orders", search: { order: list[0]?._id } }) }, duration: 10000 }));
    initPush((order) => navigate({ to: "/app/orders", search: { order } })).catch(() => {});
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
