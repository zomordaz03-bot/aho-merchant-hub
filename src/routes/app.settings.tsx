import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Globe, Volume2, Fingerprint, BellRing, Shield, FileText, Headphones, Info, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useI18n } from "@/lib/i18n";
import { getItem, setItem, removeItem } from "@/lib/storage";
import { biometricAvailable, biometricVerify, initPush, isNative, tap } from "@/lib/native";
import { APP_CONFIG } from "@/config/app";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "الإعدادات — أهو للتجار" }, { name: "description", content: "إعدادات تطبيق التجار." }, { property: "og:title", content: "الإعدادات — أهو للتجار" }, { property: "og:description", content: "إعدادات تطبيق التجار." }] }),
  component: Settings,
});

function Row({ icon, label, children, danger, onClick }: { icon: ReactNode; label: string; children?: ReactNode; danger?: boolean; onClick?: () => void }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp onClick={onClick} className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start ${danger ? "text-destructive" : ""}`}>
      <span className={danger ? "" : "text-primary"}>{icon}</span>
      <span className="flex-1 font-semibold">{label}</span>
      {children}
    </Comp>
  );
}
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2"><h2 className="px-2 text-sm font-bold text-muted-foreground">{title}</h2>
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{children}</div></section>
);

function Settings() {
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [sound, setSound] = useState(true);
  const [bio, setBio] = useState(false);
  const [del, setDel] = useState(false);
  useEffect(() => { getItem("sound").then((v) => setSound(v !== "0")); getItem("biometric").then((v) => setBio(v === "1")); }, []);
  const Chevron = <ChevronLeft className={`size-5 text-muted-foreground ${lang === "en" ? "rotate-180" : ""}`} />;

  const toggleBio = async (v: boolean) => {
    if (v) {
      if (!(await biometricAvailable())) { toast.error(t("bioUnavailable")); return; }
      if (!(await biometricVerify(t("unlockDesc")))) return;
    }
    setBio(v); await setItem("biometric", v ? "1" : "0");
  };
  const logout = async () => {
    await Promise.all(["session", "biometric", "inbox", "pushToken"].map(removeItem));
    navigate({ to: "/login", replace: true });
  };
  const deleteAccount = async () => {
    const body = encodeURIComponent(`Please delete my AHO merchant account and all associated data.\nPhone: \nDevice: ${navigator.userAgent}`);
    window.open(`mailto:${APP_CONFIG.supportEmail}?subject=${encodeURIComponent("Account deletion request")}&body=${body}`, "_blank");
    toast.success(t("deleteSent")); await logout();
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("settings")} />
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <Group title={t("general")}>
          <Row icon={<Globe />} label={t("language")}>
            <div className="flex rounded-xl bg-muted p-1">
              {(["ar", "en"] as const).map((l) => (
                <button key={l} onClick={() => { void tap(); setLang(l); }} className={`h-9 rounded-lg px-4 text-sm font-bold ${lang === l ? "bg-card shadow" : "text-muted-foreground"}`}>{l === "ar" ? "العربية" : "English"}</button>
              ))}
            </div>
          </Row>
          <Row icon={<BellRing />} label={t("enableNotif")} onClick={async () => { if (!isNative()) { toast(t("notifOnlyApp")); return; } await initPush(() => {}); }}>{Chevron}</Row>
          <Row icon={<Volume2 />} label={t("sound")}><Switch checked={sound} onCheckedChange={(v) => { setSound(v); void setItem("sound", v ? "1" : "0"); }} aria-label={t("sound")} /></Row>
          <Row icon={<Fingerprint />} label={t("biometric")}><Switch checked={bio} onCheckedChange={toggleBio} aria-label={t("biometric")} /></Row>
        </Group>
        <Group title={t("about")}>
          <Link to="/privacy"><Row icon={<Shield />} label={t("privacy")}>{Chevron}</Row></Link>
          <Link to="/terms"><Row icon={<FileText />} label={t("terms")}>{Chevron}</Row></Link>
          <Link to="/support"><Row icon={<Headphones />} label={t("support")}>{Chevron}</Row></Link>
          <Row icon={<Info />} label={t("version")}><span className="text-muted-foreground" dir="ltr">{APP_CONFIG.version}</span></Row>
        </Group>
        <Group title={t("account")}>
          <Row icon={<LogOut />} label={t("logout")} onClick={logout} />
          <Row icon={<Trash2 />} label={t("deleteAccount")} danger onClick={() => setDel(true)} />
        </Group>
      </div>
      <AlertDialog open={del} onOpenChange={setDel}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{t("deleteAccount")}</AlertDialogTitle><AlertDialogDescription>{t("deleteConfirm")}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{t("cancel")}</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={deleteAccount}>{t("confirm")}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
