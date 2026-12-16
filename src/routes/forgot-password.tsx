import { PROMOS } from "@/lib/promo-images";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Eye, EyeOff, Headphones, Loader2, MessageCircle, Phone } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { waLink } from "@/lib/merchant-extras";
import { Button } from "@/components/ui/button";
import { AuthShell, inputCls } from "@/components/AuthShell";
import { useI18n } from "@/lib/i18n";
import { isEmail, isPhone, normalizeId, requestResetCode, resetPassword } from "@/lib/auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "نسيت كلمة المرور — AHO Partner" }, { name: "description", content: "استعد كلمة مرور حساب محلك على أهو بكود تحقق." },
    { property: "og:title", content: "نسيت كلمة المرور — AHO Partner" }, { property: "og:description", content: "استعد كلمة مرور حساب محلك على أهو بكود تحقق." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ...PROMOS.slice(1, 2).flatMap(({ src }) => [{ property: "og:image", content: src }, { name: "twitter:image", content: src }]),
  ] }),
  component: Forgot,
});

function Forgot() {
  const { t, te } = useI18n();
  const [step, setStep] = useState<"id" | "code" | "done" | "support">("id");
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return;
    const tm = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(tm);
  }, [cooldown]);

  const send = async () => {
    const v = normalizeId(id);
    if (!isEmail(v) && !isPhone(v)) return setError(t("badId"));
    // Owner decision: no code by phone for merchants; phone-only accounts are reset by an admin.
    if (isPhone(v)) { setError(""); return setStep("support"); }
    setBusy(true); setError("");
    try { const r = await requestResetCode(v); setCooldown(r.resend); setStep("code"); }
    catch (e) { setError(e instanceof Error ? e.message : t("genericError")); }
    finally { setBusy(false); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (step === "id") return send();
    if (!/^\d{6}$/.test(code)) return setError(t("badCode"));
    if (pass.length < 8) return setError(t("shortPass"));
    if (pass !== confirm) return setError(t("passMismatch"));
    setBusy(true); setError("");
    try { await resetPassword(id, code, pass); setStep("done"); }
    catch (e) { setError(e instanceof Error ? e.message : t("genericError")); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell back title={step === "done" ? t("resetDone") : step === "support" ? t("supportResetTitle") : t("forgotTitle")} desc={step === "id" ? t("forgotDesc") : step === "code" ? t("codeSent") : undefined}>
      {step === "support" ? (
        <div className="space-y-4 text-center">
          <Headphones className="mx-auto size-14 text-primary" />
          <p className="leading-7 text-muted-foreground">{t("supportResetDesc")}</p>
          <p dir="ltr" className="text-sm font-bold text-primary">{normalizeId(id)}</p>
          <Button asChild size="lg" className="h-12 w-full font-bold">
            <a href={`tel:${APP_CONFIG.supportPhone}`}><Phone /> {t("callSupport")} <span dir="ltr">{APP_CONFIG.supportPhone}</span></a>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 w-full border-[#25D366] font-bold text-[#128C7E]">
            <a href={waLink(APP_CONFIG.supportWhatsapp, `${t("supportResetMsg")} ${normalizeId(id)}`)} target="_blank" rel="noreferrer"><MessageCircle /> {t("whatsappSupport")}</a>
          </Button>
          <Button type="button" variant="link" onClick={() => { setStep("id"); setId(""); setError(""); }}>{t("useEmailInstead")}</Button>
        </div>
      ) : step === "done" ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto size-14 text-primary" />
          <p className="text-muted-foreground">{t("resetDoneDesc")}</p>
          <Button asChild size="lg" className="h-12 w-full font-bold"><Link to="/login">{t("login")}</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {step === "id" ? (
            <label className="block text-sm font-semibold">{t("idLabel")}
              <input className={inputCls} dir="ltr" inputMode="email" placeholder="name@example.com" value={id} onChange={(e) => setId(e.target.value)} disabled={busy} />
            </label>
          ) : (
            <>
              <p dir="ltr" className="text-center text-sm font-bold text-primary">{normalizeId(id)}</p>
              <label className="block text-sm font-semibold">{t("code")}
                <input className={`${inputCls} text-center tracking-[0.5em]`} dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(normalizeId(e.target.value).replace(/\D/g, "").slice(0, 6))} disabled={busy} />
              </label>
              <label className="block text-sm font-semibold">{t("newPassword")}
                <div className="relative">
                  <input className={`${inputCls} pe-12`} type={show ? "text" : "password"} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} disabled={busy} />
                  <Button type="button" variant="ghost" size="icon" className="absolute bottom-1.5 end-1.5 size-9 text-primary hover:bg-primary/10 [&_svg]:size-5" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={t("togglePass")}>{show ? <EyeOff /> : <Eye />}</Button>
                </div>
              </label>
              <label className="block text-sm font-semibold">{t("confirmPassword")}
                <div className="relative">
                  <input className={`${inputCls} pe-12`} type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={busy} />
                  <Button type="button" variant="ghost" size="icon" className="absolute bottom-1.5 end-1.5 size-9 text-primary hover:bg-primary/10 [&_svg]:size-5" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={t("togglePass")}>{show ? <EyeOff /> : <Eye />}</Button>
                </div>
              </label>
            </>
          )}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">{te(error)}</p>}
          <Button type="submit" size="lg" className="h-12 w-full text-base font-bold" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}{step === "id" ? t("sendCode") : t("savePassword")}
          </Button>
          {step === "code" && (
            <div className="flex justify-between">
              <Button type="button" variant="link" disabled={busy || cooldown > 0} onClick={send}>{cooldown > 0 ? `${t("resendIn")} ${cooldown}` : t("resend")}</Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => { setStep("id"); setError(""); setCode(""); }}>{t("changeId")}</Button>
            </div>
          )}
        </form>
      )}
    </AuthShell>
  );
}
