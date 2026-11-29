import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileCheck2, Loader2, Printer, Upload, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import { getItem } from "@/lib/storage";
import { isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";
import { CONTRACT_PDF_PATH, contractFileProblem, uploadStatusLabel, type ContractUpload } from "@/lib/contract-upload";
import { listContractUploads, uploadSignedContract } from "@/lib/contract-upload.functions";

const viaHost = (url: RequestInfo | URL, init?: RequestInit) => fetch(isNative() ? new URL(String(url), APP_CONFIG.appServiceOrigin).href : url, init);
async function token() {
  try { const s = JSON.parse((await getItem("session")) ?? "null"); return typeof s?.tokens?.accessToken === "string" ? s.tokens.accessToken as string : ""; } catch { return ""; }
}

export function ContractUploadPanel({ showSteps = true }: { showSteps?: boolean }) {
  const { tx, lang } = useI18n();
  const send = useServerFn(uploadSignedContract);
  const list = useServerFn(listContractUploads);
  const input = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<ContractUpload[] | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const t = await token();
    if (!t) return setError("سجّل دخولك الأول عشان ترفع العقد.");
    const r = await list({ data: { token: t }, fetch: viaHost }).catch(() => ({ ok: false as const, message: "تعذر الاتصال بالسيرفر." }));
    if (r.ok) setUploads(r.uploads); else setError(r.message);
  }, [list]);
  useEffect(() => { void load(); }, [load]);

  const download = () => {
    const url = new URL(CONTRACT_PDF_PATH, isNative() ? APP_CONFIG.appServiceOrigin : window.location.origin).href;
    if (isNative()) { window.open(url, "_blank"); return; }
    const a = document.createElement("a"); a.href = url; a.download = "AHO-Merchant-Contract.pdf"; a.click();
  };

  const pick = async (file: File | undefined) => {
    if (!file || busy) return;
    setError(""); setDone("");
    const problem = contractFileProblem(file.size, new Uint8Array(await file.slice(0, 8).arrayBuffer()));
    if (problem) { setError(problem); return; }
    const t = await token();
    if (!t) { setError("سجّل دخولك الأول عشان ترفع العقد."); return; }
    setBusy(true);
    try {
      const fd = new FormData(); fd.set("token", t); fd.set("file", file);
      const r = await send({ data: fd, fetch: viaHost });
      if (r.ok) { setUploads((u) => [r.upload, ...(u ?? [])]); setDone("وصلنا العقد واتحفظ عندنا. هنراجعه ونبلغك بالاعتماد."); }
      else setError(r.message);
    } catch { setError("تعذر رفع العقد. اتأكد من الإنترنت وحاول تاني."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };

  return <section className="space-y-5 rounded-xl border-2 border-primary/30 bg-card p-4" aria-labelledby="contract-upload-title">
    <h2 id="contract-upload-title" className="text-lg font-extrabold">{tx("توقيع العقد ورفعه")}</h2>
    {showSteps && <ol className="space-y-3 text-sm leading-7">
      <li className="flex gap-3"><Download className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("١. حمّل العقد")}</b> — {tx("ملف PDF جاهز للطباعة فيه كل البنود.")}</span></li>
      <li className="flex gap-3"><Printer className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٢. اطبعه واملا بياناتك")}</b> — {tx("اكتب بخط واضح في الفراغات: اسم المنشأة، السجل التجاري، الرقم الضريبي، العنوان، اسم الممثل وصفته.")}</span></li>
      <li className="flex gap-3"><PenLine className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٣. وقّع واختم")}</b> — {tx("وقّع على كل صفحة في المكان المخصص، واكتب التاريخ، وحط ختم المنشأة لو موجود.")}</span></li>
      <li className="flex gap-3"><Upload className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٤. ارفعه هنا")}</b> — {tx("صوّر كل الصفحات أو امسحها في ملف PDF واحد (أو صورة واضحة) وارفعه. الحد الأقصى 10 ميجا.")}</span></li>
    </ol>}
    <p className="rounded-md bg-brand-accent/25 p-3 text-sm leading-7">{tx("مهم: العقد مش بيتملى جوه التطبيق. لازم تطبع الملف وتملاه بإيدك وتوقّعه، وبعدين ترفع النسخة الموقّعة هنا. العقد بيبقى ساري بعد ما فريق أهو يراجعه ويعتمده.")}</p>
    <div className="flex flex-wrap gap-3">
      <Button type="button" variant="outline" onClick={download}><Download />{tx("تحميل العقد PDF")}</Button>
      <Button type="button" onClick={() => input.current?.click()} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}{busy ? tx("جاري الرفع…") : tx("رفع العقد الموقّع")}</Button>
      <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" className="hidden" aria-label={tx("ملف العقد الموقّع")} onChange={(e) => void pick(e.target.files?.[0])} />
    </div>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{tx(error)}</p>}
    {done && <p role="status" className="text-sm font-semibold text-primary">{tx(done)}</p>}
    {uploads && uploads.length > 0 && <div className="space-y-2"><h3 className="text-sm font-bold">{tx("الملفات اللي رفعتها")}</h3>
      <ul className="divide-y divide-border">{uploads.map((u) => <li key={u.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-2">
        <FileCheck2 className="size-5 shrink-0 text-primary" />
        <div className="min-w-0"><p className="truncate text-sm font-semibold" dir="auto">{u.fileName}</p><p className="text-xs text-muted-foreground">{tx(uploadStatusLabel(u.status))} · {new Date(u.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</p></div>
      </li>)}</ul></div>}
  </section>;
}
