import { useEffect, useRef, useState } from "react";
import SignaturePad from "signature_pad";
import { Eraser, PenLine, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";

/** Local preview only; no signature is submitted or persisted. */
export function ContractSignaturePreview() {
  const { tx } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<SignaturePad | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [verify, setVerify] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const ink = getComputedStyle(element).getPropertyValue("--contract-ink").trim();
    const signature = new SignaturePad(element, { penColor: ink, minWidth: 1, maxWidth: 2.5 });
    pad.current = signature;
    const resize = () => {
      const data = signature.toData();
      const bounds = element.getBoundingClientRect();
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      element.width = bounds.width * ratio; element.height = bounds.height * ratio;
      element.getContext("2d")?.scale(ratio, ratio);
      signature.clear(); signature.fromData(data);
    };
    const end = () => { setDrawn(!signature.isEmpty()); setVerify(false); };
    const observer = new ResizeObserver(resize); observer.observe(element);
    signature.addEventListener("endStroke", end);
    return () => { observer.disconnect(); signature.removeEventListener("endStroke", end); signature.off(); pad.current = null; };
  }, []);
  return <section className="space-y-4 border-t border-border pt-6">
    <h2 className="flex items-center gap-2 text-lg font-bold"><PenLine className="size-5 text-primary" />{tx("التوقيع على الشاشة")}</h2>
    <p className="text-sm leading-7 text-muted-foreground">{tx("معاينة فقط: التوقيع المرسوم والموافقة لا يتم إرسالهما أو حفظهما حاليًا.")}</p>
    <div className="overflow-hidden rounded-lg border border-border">
      <canvas ref={canvas} aria-label={tx("مساحة رسم التوقيع")} className="contract-signature-canvas block h-48 w-full touch-none" />
      <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
        <p className="text-xs text-muted-foreground" role="status">{tx(drawn ? "تم رسم توقيع للمعاينة فقط" : "لم ترسم توقيعًا بعد")}</p>
        <Button type="button" variant="ghost" size="icon" aria-label={tx("مسح التوقيع")} title={tx("مسح التوقيع")} onClick={() => { pad.current?.clear(); setDrawn(false); setAgreed(false); setVerify(false); }}><Eraser /></Button>
      </div>
    </div>
    <label className="flex items-start gap-3 text-sm leading-7"><Checkbox checked={agreed} onCheckedChange={(value) => { setAgreed(value === true); setVerify(false); }} className="mt-1" /><span>{tx("قرأت البنود وأوافق عليها بصفتي ممثلًا مفوضًا للتاجر")}</span></label>
    <Button type="button" disabled={!drawn || !agreed} onClick={() => setVerify(true)} className="min-h-12 w-full"><ShieldCheck />{tx("متابعة لكود التحقق")}</Button>
    {verify && <section className="space-y-3 border-t border-border pt-4">
      <h3 className="font-bold">{tx("تأكيد التوقيع بكود تحقق")}</h3>
      <p className="text-sm leading-7 text-muted-foreground">{tx("لم يتم إرسال كود. خدمة التحقق من رقم حسابك لم تُفعّل بعد.")}</p>
      <Button type="button" variant="outline" disabled>{tx("إرسال كود التحقق")}</Button>
      <label className="block space-y-2 text-sm"><span>{tx("كود التحقق")}</span><Input type="text" inputMode="numeric" autoComplete="one-time-code" disabled aria-label={tx("كود التحقق")} /></label>
      <Button type="button" disabled className="min-h-12 w-full"><PenLine />{tx("موافق وتوقيع العقد")}</Button>
    </section>}
    <p role="status" className="border-s-4 border-brand-accent bg-muted p-3 text-sm leading-7">{tx("إرسال التوقيع غير متاح حتى اعتماد العقد وربط التحقق والحفظ الآمن على السيرفر.")}</p>
  </section>;
}