import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2, Store, Smartphone, Lock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthShell, inputCls } from "@/components/AuthShell";
import { useI18n } from "@/lib/i18n";
import { merchantLogin } from "@/lib/auth";
import { demoSession } from "@/lib/demo";
import { setItem } from "@/lib/storage";
import { getItem, removeItem } from "@/lib/storage";
import { merchantAppLink } from "@/lib/app-navigation";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [
    { title: "تسجيل الدخول — أهو للتجار" }, { name: "description", content: "سجّل دخولك بحساب محلك على أهو." },
    { property: "og:title", content: "تسجيل الدخول — أهو للتجار" }, { property: "og:description", content: "سجّل دخولك بحساب محلك على أهو." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Login,
});

function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!id.trim() || !pass) return setError(t("fillAll"));
    setBusy(true); setError("");
    try {
      await merchantLogin(id, pass);
      const target = merchantAppLink((await getItem("pendingAppLink")) || "");
      await removeItem("pendingAppLink");
      if (target) await navigate({ to: target.to, search: { order: target.order }, replace: true });
      else await navigate({ to: "/app/dashboard", replace: true });
    }
    catch (err) { setError(err instanceof Error ? err.message : t("genericError")); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title={t("loginTitle")} desc={t("loginDesc")}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block text-sm font-semibold">{t("idLabel")}
          <div className="relative"><Smartphone aria-hidden="true" className="pointer-events-none absolute bottom-3.5 start-3.5 size-5 text-muted-foreground" />
          <input className={`${inputCls} ps-11`} dir="ltr" inputMode="email" autoComplete="username" placeholder="01xxxxxxxxx" value={id} onChange={(e) => setId(e.target.value)} disabled={busy} /></div>
        </label>
        <label className="block text-sm font-semibold">{t("password")}
          <div className="relative">
            <Lock aria-hidden="true" className="pointer-events-none absolute bottom-3.5 start-3.5 size-5 text-muted-foreground" />
            <input className={`${inputCls} ps-11 pe-12`} placeholder="••••••••" type={show ? "text" : "password"} autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} disabled={busy} />
            <Button type="button" variant="ghost" size="icon" className="absolute bottom-1.5 end-1.5 size-9 text-primary hover:bg-primary/10 [&_svg]:size-5" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={t("togglePass")}>{show ? <EyeOff /> : <Eye />}</Button>
          </div>
        </label>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-bold text-primary">{t("forgot")}</Link>
        </div>
        {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="h-14 w-full rounded-2xl text-base font-extrabold shadow-brand" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}{busy ? t("loading") : t("login")}{!busy && <ArrowLeft className="ms-auto" />}
        </Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("or")}<span className="h-px flex-1 bg-border" /></div>
      <Button asChild size="lg" className="h-14 w-full rounded-2xl bg-brand-accent font-bold text-brand-accent-foreground shadow-warm hover:bg-brand-accent/90">
        <Link to="/register"><Store />{t("register")}</Link>
      </Button>
      <Button type="button" variant="outline" size="lg" className="mt-3 h-12 w-full rounded-2xl border-dashed border-primary/40 font-bold text-primary"
        onClick={async () => { await setItem("session", demoSession()); await navigate({ to: "/app/dashboard", replace: true }); }}>
        تصفح التطبيق بدون حساب (تجريبي)
      </Button>
    </AuthShell>
  );
}
