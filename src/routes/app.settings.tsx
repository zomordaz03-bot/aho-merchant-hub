import { FeatureGate } from "@/components/FeatureGate";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Globe, Volume2, Fingerprint, BellRing, Shield, FileText, Headphones, Info, LogOut, Trash2, Store, Wallet, Star, Clock, ChefHat, TicketPercent, QrCode, BarChart3, MessageSquareWarning, Moon, Type } from "lucide-react";
import { applyAppearance, type FontScale, type Theme } from "@/lib/merchant-pro";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useI18n } from "@/lib/i18n";
import { getItem, setItem, removeItem } from "@/lib/storage";
import { biometricAvailable, biometricVerify, setOrderNotifications, tap } from "@/lib/native";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import { requestDeletion, cancelDeletion, logoutMerchant, type DeletionTicket } from "@/lib/api";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "الإعدادات — أهو للتجار" }, { name: "description", content: "إعدادات تطبيق التجار." }, { property: "og:title", content: "الإعدادات — أهو للتجار" }, { property: "og:description", content: "إعدادات تطبيق التجار." }] }),
  component: Settings,
});

function Row({ icon, label, children, danger, onClick }: { icon: ReactNode; label: string; children?: ReactNode; danger?: boolean; onClick?: () => void }) {
  const content = <>
      <span className={danger ? "" : "text-primary"}>{icon}</span>
      <span className="flex-1 font-semibold">{label}</span>
      {children}
    </>;
  const className = `flex min-h-14 w-full items-center justify-start gap-3 px-4 py-2 text-start ${danger ? "text-destructive" : ""}`;
  return onClick ? <Button variant="ghost" onClick={onClick} className={className}>{content}</Button> : <div className={className}>{content}</div>;
}
function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return <div className="flex rounded-xl bg-muted p-1">{options.map(([v, l]) => <button key={v} type="button" onClick={() => onChange(v)} className={`h-9 rounded-lg px-2.5 text-xs font-bold ${value === v ? "bg-card shadow" : "text-muted-foreground"}`}>{l}</button>)}</div>;
}
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2"><h2 className="px-2 text-sm font-bold text-muted-foreground">{title}</h2>
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{children}</div></section>
);

function Settings() {
  const { tx } = useI18n();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [sound, setSound] = useState(true);
  const [loud, setLoud] = useState(true);
  const [bio, setBio] = useState(false);
  const [del, setDel] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  useEffect(() => { getItem("sound").then((v) => setSound(v !== "0")); getItem("loudAlarm").then((v) => setLoud(v !== "0")); getItem("biometric").then((v) => setBio(v === "1")); getItem("notificationsEnabled").then((v) => setNotifications(v === "1")); }, []);
  const [theme, setTheme] = useState<Theme>("system");
  const [font, setFont] = useState<FontScale>("normal");
  useEffect(() => { void getItem("theme").then((v) => v && setTheme(v as Theme)); void getItem("fontScale").then((v) => v && setFont(v as FontScale)); }, []);
  const Chevron = <ChevronLeft className={`size-5 text-muted-foreground ${lang === "en" ? "rotate-180" : ""}`} />;

  const toggleBio = async (v: boolean) => {
    if (v) {
      if (!(await biometricAvailable())) { toast.error(t("bioUnavailable")); return; }
      if (!(await biometricVerify(t("unlockDesc")))) return;
    }
    setBio(v); await setItem("biometric", v ? "1" : "0");
  };
  const logout = async () => {
    try { await setOrderNotifications(false, () => {}); } catch { toast.error(tx("تعذر إيقاف إشعارات الجهاز. اقفلها من إعدادات الموبايل.")); }
    const revoked = await logoutMerchant();
    if (!revoked) toast.warning(t("revokeWarning"));
    navigate({ to: "/login", replace: true });
  };
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [ticket, setTicket] = useState<DeletionTicket | null>(null);
  const deleteAccount = async () => {
    setBusy(true); setResult(null);
    try {
      const r = await requestDeletion(reason.trim(), password);
      setPassword("");
      if (r.requestId && r.receipt) { const tk = { requestId: r.requestId, receipt: r.receipt }; setTicket(tk); await setItem("deletionTicket", JSON.stringify(tk)); }
      const days = r.executionDays ?? 7;
      setResult({ ok: true, text: lang === "en" ? `Deletion request received. Your account will be deleted within ${days} days; you can cancel before then.` : `تم استلام طلب حذف حسابك. هيتحذف الحساب وبياناته نهائيًا خلال ${days.toLocaleString("ar-EG")} أيام، وتقدر تلغي الطلب قبلها.` });
    } catch (e) { setResult({ ok: false, text: tx((e as Error).message) }); }
    finally { setBusy(false); }
  };
  const undoDelete = async () => {
    const tk = ticket ?? JSON.parse((await getItem("deletionTicket")) || "null");
    if (!tk) return;
    setBusy(true);
    try { await cancelDeletion(tk); await removeItem("deletionTicket"); setTicket(null); setResult(null); setDel(false); toast.success(tx("تم إلغاء طلب حذف الحساب.")); }
    catch (e) { toast.error(tx((e as Error).message)); } finally { setBusy(false); }
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("settings")} />
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <Group title={tx("المحل")}>
          <Link to="/app/store"><Row icon={<Store />} label={tx("بيانات المحل والصور ومواعيد الشغل")}>{Chevron}</Row></Link>
          <FeatureGate path="/store/wallet"><Link to="/app/wallet"><Row icon={<Wallet />} label={tx("المحفظة وكشف الحساب")}>{Chevron}</Row></Link></FeatureGate>
          <FeatureGate path="/store/reviews"><Link to="/app/reviews"><Row icon={<Star />} label={tx("تقييمات العملاء")}>{Chevron}</Row></Link></FeatureGate>
          <FeatureGate path="/store/hours"><Link to="/app/hours"><Row icon={<Clock />} label={tx("مواعيد الشغل والإجازات")}>{Chevron}</Row></Link></FeatureGate>
          <Link to="/app/kitchen"><Row icon={<ChefHat />} label={tx("شاشة المطبخ")}>{Chevron}</Row></Link>
          <FeatureGate path="/store/coupons"><Link to="/app/promos"><Row icon={<TicketPercent />} label={tx("العروض والكوبونات والكومبو")}>{Chevron}</Row></Link></FeatureGate>
          <Link to="/app/reports"><Row icon={<BarChart3 />} label={tx("التقارير والتحميل")}>{Chevron}</Row></Link>
          <FeatureGate path="/store/complaints"><Link to="/app/complaints"><Row icon={<MessageSquareWarning />} label={tx("الشكاوى والمرتجعات")}>{Chevron}</Row></Link></FeatureGate>
          <Link to="/app/share"><Row icon={<QrCode />} label={tx("رابط المحل ورمز QR")}>{Chevron}</Row></Link>
        </Group>
        <Group title={tx("الشكل")}>
          <Row icon={<Moon />} label={tx("الوضع")}><Seg value={theme} options={[["system", tx("تلقائي")], ["light", tx("فاتح")], ["dark", tx("ليلي")]]} onChange={(v) => { setTheme(v as Theme); void setItem("theme", v); applyAppearance(v as Theme, font); }} /></Row>
          <Row icon={<Type />} label={tx("حجم الخط")}><Seg value={font} options={[["normal", tx("عادي")], ["large", tx("كبير")], ["xlarge", tx("أكبر")]]} onChange={(v) => { setFont(v as FontScale); void setItem("fontScale", v); applyAppearance(theme, v as FontScale); }} /></Row>
        </Group>
        <Group title={t("general")}>
          <Row icon={<Globe />} label={t("language")}>
            <div className="flex rounded-xl bg-muted p-1">
              {(["ar", "en"] as const).map((l) => (
                <button key={l} onClick={() => { void tap(); setLang(l); }} className={`h-9 rounded-lg px-4 text-sm font-bold ${lang === l ? "bg-card shadow" : "text-muted-foreground"}`}>{l === "ar" ? "العربية" : "English"}</button>
              ))}
            </div>
          </Row>
          <Row icon={<BellRing />} label={tx("إشعارات الطلبات الجديدة")}><Switch checked={notifications} disabled={notificationBusy} aria-label={tx("إشعارات الطلبات الجديدة")} onCheckedChange={async (value) => {
            setNotificationBusy(true); setNotificationError("");
            try { await setOrderNotifications(value, (order) => navigate({ to: "/app/orders", search: { order } })); setNotifications(value); toast.success(value ? tx("تم تفعيل إشعارات الطلبات.") : tx("تم إيقاف إشعارات الطلبات.")); }
            catch (error) { setNotificationError((error as Error).message); }
            finally { setNotificationBusy(false); }
          }} /></Row>
          {notificationError && <p role="alert" className="px-4 py-3 text-sm text-destructive">{tx(notificationError)}</p>}
          {!APP_CONFIG.pushEnabled && <p className="px-4 py-3 text-sm text-muted-foreground">{tx("التنبيه المباشر شغال والتطبيق مفتوح (رنة واهتزاز مع كل طلب جديد). الإشعارات والتطبيق مقفول هتشتغل بعد ربط Firebase.")}</p>}
          <Row icon={<Volume2 />} label={t("sound")}><Switch checked={sound} onCheckedChange={(v) => { setSound(v); void setItem("sound", v ? "1" : "0"); }} aria-label={t("sound")} /></Row>
          <Row icon={<BellRing />} label={tx("رنة مستمرة لحد ما ترد على الطلب")}><Switch checked={loud} onCheckedChange={(v) => { setLoud(v); void setItem("loudAlarm", v ? "1" : "0"); }} aria-label={tx("رنة مستمرة")} /></Row>
          <Row icon={<Fingerprint />} label={t("biometric")}><Switch checked={bio} onCheckedChange={toggleBio} aria-label={t("biometric")} /></Row>
        </Group>
        <Group title={t("about")}>
          <Link to="/app/files"><Row icon={<FileText />} label={tx("ملفات التاجر")}>{Chevron}</Row></Link>
          <Link to="/app/contract"><Row icon={<FileText />} label={tx("عقد التعاون")}>{Chevron}</Row></Link>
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
      <AlertDialog open={del} onOpenChange={(o) => { if (!busy) { setDel(o); if (!o) { setResult(null); setPassword(""); } } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteAccount")}</AlertDialogTitle>
            <AlertDialogDescription>{result ? "" : tx("هل أنت متأكد؟ هيتم حذف حساب المحل وكل بياناته نهائيًا، والخطوة دي مش ممكن الرجوع فيها بعد التنفيذ.")}</AlertDialogDescription>
          </AlertDialogHeader>
          {result && (
            <p role="status" className={`rounded-xl p-3 text-sm font-semibold ${result.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>{result.text}</p>
          )}
          {!result?.ok && <>
            <label className="block space-y-1 text-sm font-semibold">{t("password")}<input aria-label={t("password")} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} className="h-11 w-full rounded-xl border border-input bg-background px-3" /></label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder={tx("سبب الحذف (اختياري)")}
              className="min-h-20 w-full rounded-xl border border-input bg-background p-3 text-sm" />
          </>}
          <AlertDialogFooter>
            {result?.ok ? (<>
              {ticket && <Button variant="outline" disabled={busy} onClick={undoDelete}>{tx("إلغاء طلب الحذف")}</Button>}
              <Button onClick={logout}>{t("logout")}</Button>
            </>) : (<>
              <AlertDialogCancel disabled={busy}>{t("cancel")}</AlertDialogCancel>
              <Button disabled={busy || !password.trim()} onClick={deleteAccount} className="h-11 rounded-xl bg-destructive px-4 font-bold text-destructive-foreground disabled:opacity-60">{busy ? t("loading") : t("confirm")}</Button>
            </>)}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
