import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, FileCheck2, FileText, Printer, Scale, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { isNative } from "@/lib/native";
import { contractFields, contractIssues, contractMarkdown, contractSections, emptyContract } from "@/lib/merchant-contract";

export const Route = createFileRoute("/merchant-contract")({
  head: () => ({ meta: [
    { title: "عقد تعاون المتجر — أهو للتجار" },
    { name: "description", content: "مسودة عقد تعاون متوازن بين متجر ومنصة أهو للمراجعة القانونية قبل التوقيع الإلكتروني." },
    { property: "og:title", content: "عقد تعاون المتجر — أهو للتجار" },
    { property: "og:description", content: "تجهيز بيانات الاتفاق والعمولة والتسويات ومسودة حقوق والتزامات الطرفين." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ContractPage,
});

function ContractPage() {
  const { tx, lang } = useI18n();
  const [draft, setDraft] = useState(emptyContract);
  const [tab, setTab] = useState<"details" | "preview">("details");
  const [checked, setChecked] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => { setNative(isNative()); }, []);
  const issues = contractIssues(draft);
  const sections = contractSections(draft);
  const download = () => {
    const url = URL.createObjectURL(new Blob(["\ufeff", contractMarkdown(draft)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "AHO-Merchant-Contract-DRAFT.md";
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return <div className="contract-workspace min-h-dvh bg-background" dir={lang === "ar" ? "rtl" : "ltr"}>
    <div className="contract-no-print"><PageHeader title={tx("عقد التعاون")} back /></div>
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8">
      <header className="contract-no-print mb-6 space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-3 text-sm font-bold"><FileCheck2 className="size-6 text-primary" /><span className="text-primary">AHO / {tx("عقد التعاون")}</span><span className="border-s-2 border-brand-accent ps-3 text-muted-foreground">{tx("مسودة غير موقّعة")}</span></div>
        <h1 className="text-2xl font-extrabold md:text-3xl">{tx("عقد تعاون متجر مع أهو")}</h1>
        <p className="max-w-3xl text-sm leading-7 text-muted-foreground">{tx("مراجعة قانونية مطلوبة قبل التوقيع؛ هذا النموذج لا يضمن الحجية القانونية وحده.")}</p>
        <div className="flex items-start gap-2 text-sm leading-7"><ShieldCheck className="mt-1 size-5 shrink-0 text-primary" /><p>{tx("التوقيع الإلكتروني غير مفعّل")} — {tx("يلزم اختيار مزود توقيع والتحقق من ممثلي الطرفين قبل إرسال أي عقد.")}</p></div>
      </header>
      <div className="contract-no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={tx("عقد التعاون")} className="flex border-b border-border">
          <Button id="contract-details-tab" role="tab" aria-selected={tab === "details"} aria-controls="contract-details" variant="ghost" className={tab === "details" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"} onClick={() => setTab("details")}><FileText />{tx("بيانات الاتفاق")}</Button>
          <Button id="contract-preview-tab" role="tab" aria-selected={tab === "preview"} aria-controls="contract-preview" variant="ghost" className={tab === "preview" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"} onClick={() => setTab("preview")}><Scale />{tx("معاينة العقد")}</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={download} disabled={native}><Download />{tx("تنزيل المسودة")}</Button>
          <Button variant="outline" onClick={() => window.print()} disabled={native || tab !== "preview"}><Printer />{tx("طباعة / PDF")}</Button>
        </div>
      </div>
      {native && <p className="contract-no-print mb-4 text-sm text-muted-foreground">{tx("تنزيل وطباعة المسودة متاحان من متصفح الموقع.")}</p>}
      {tab === "details" && <form id="contract-details" role="tabpanel" aria-labelledby="contract-details-tab" className="contract-no-print space-y-8" onSubmit={(event) => { event.preventDefault(); setChecked(true); if (issues.length === 0) setTab("preview"); }} noValidate>
        <div className="border-s-4 border-brand-accent bg-muted px-4 py-3 text-sm leading-7">
          <p>{tx("العمولات والمدد تُستكمل باتفاق الطرفين، وليست أسعارًا معتمدة من أهو.")}</p>
          <p className="text-muted-foreground">{tx("بيانات هذه المسودة لا تُحفظ؛ مغادرة الصفحة تفقد التعديلات.")}</p>
        </div>
        {["الأطراف", "الاتفاق المالي والمدة", "الإنهاء وتسوية النزاعات"].map((group, index) => <fieldset key={group} className="border-b border-border pb-7">
          <legend className="mb-5 flex items-center gap-3 text-lg font-bold"><span className="text-primary">0{index + 1}</span>{tx(group)}</legend>
          <div className="grid gap-5 md:grid-cols-2">{contractFields.filter((field) => field.group === group).map(({ key, label, type }) => <div key={key} className="space-y-2">
            <label htmlFor={`contract-${key}`} className="block text-sm font-semibold leading-6">{tx(label)}</label>
            <Input id={`contract-${key}`} type={type} value={draft[key]} maxLength={500} {...(type === "number" ? { min: 0, max: 100, step: "0.01" } : {})} aria-invalid={checked && issues.includes(key)} aria-describedby={checked && issues.includes(key) ? "contract-errors" : undefined} className="h-12 bg-card" onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))} />
          </div>)}</div>
        </fieldset>)}
        {checked && issues.length > 0 && <p id="contract-errors" role="alert" className="text-sm font-semibold text-destructive">{tx("استكمل أو صحح الحقول المحددة قبل تجهيز النسخة للمراجعة.")}</p>}
        <Button type="submit" className="min-h-12"><FileText />{tx("معاينة العقد")}</Button>
      </form>}
      <article id="contract-preview" role="tabpanel" aria-labelledby="contract-preview-tab" className={`contract-document mx-auto max-w-3xl space-y-6 border border-border bg-card p-5 leading-8 md:p-10 ${tab === "preview" ? "" : "hidden"}`} dir="rtl" lang="ar">
        <header className="border-b-4 border-brand-accent pb-5">
          <p className="text-sm font-bold text-primary">أهو / اتفاق تعاون تجاري / إصدار النموذج 1.0</p>
          <h2 className="my-3 text-2xl font-extrabold">عقد تعاون متجر مع منصة أهو</h2>
          <p className="font-bold text-destructive">مسودة غير موقّعة — للمراجعة القانونية فقط</p>
        </header>
        {sections.map(({ title, text }) => <section key={title} className="space-y-2"><h3 className="text-lg font-bold">{title}</h3><p className="whitespace-pre-line break-words text-sm leading-8">{text}</p></section>)}
        <footer className="border-t border-border pt-4 text-sm text-muted-foreground">لم يوقع أي طرف هذا المستند. بيانات التوقيع وسجل الإثبات تستكمل لدى مزود التوقيع بعد المراجعة.</footer>
      </article>
      <aside className="contract-no-print mt-8 border-t border-border pt-6">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Scale className="size-5 text-primary" />{tx("اقتراحات قبل الاعتماد")}</h2>
        <ul className="list-disc space-y-2 ps-5 text-sm leading-7 text-muted-foreground">{["توقيع الطرفين، وليس التاجر فقط، مع نسخة نهائية لكل طرف.", "تثبيت العمولات والملاحق قبل التوقيع، وأي تعديل يحتاج موافقة جديدة.", "حفظ سجل إثبات وتحقق من التوقيع لدى خدمة مناسبة للقانون المحلي."].map((text) => <li key={text}>{tx(text)}</li>)}</ul>
      </aside>
    </div>
  </div>;
}