import { useRef, useState } from "react";
import { Download, FileCheck2, Loader2, Printer, Upload, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";
import { CONTRACT_PDF_PATH } from "@/lib/contract-upload";
import { parseContractRecords, contractStatusLabel } from "@/lib/contract-records";
import { uploadMerchantContract } from "@/lib/merchant-contract-files";
import { prepareContractFile } from "@/lib/contract-pages";
import { useStoreData } from "@/hooks/use-store-data";

export function ContractUploadPanel({ showSteps = true, showUploads = true, onUploaded }: { showSteps?: boolean; showUploads?: boolean; onUploaded?: () => void }) {
  const { tx, lang, te } = useI18n();
  const resource = useStoreData<unknown>("/store/contracts");
  const input = useRef<HTMLInputElement>(null);
  const uploads = resource.data === null ? null : parseContractRecords(resource.data);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setError(""); setDone("");
    if (!isNative()) {
      const a = document.createElement("a"); a.href = new URL(CONTRACT_PDF_PATH, window.location.origin).href; a.download = "AHO-Merchant-Contract.pdf"; a.click();
      return;
    }
    try {
      // The PDF ships inside the app bundle, so it is saved straight to the phone without opening a link.
      const res = await fetch(CONTRACT_PDF_PATH);
      if (!res.ok) throw new Error("missing");
      const bytes = new Uint8Array(await res.arrayBuffer());
      let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      const data = btoa(bin);
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const { Capacitor } = await import("@capacitor/core");
      const name = "AHO-Partner-Contract.pdf";
      if (Capacitor.getPlatform() === "android") {
        try {
          await Filesystem.writeFile({ path: name, data, directory: Directory.Documents, recursive: true });
          setDone("تم تحميل العقد في مجلد Documents على موبايلك.");
          return;
        } catch { /* fall back to the share sheet below */ }
      }
      const saved = await Filesystem.writeFile({ path: `shared/${name}`, data, directory: Directory.Cache, recursive: true });
      const { Share } = await import("@capacitor/share");
      await Share.share({ title: name, files: [saved.uri] });
    } catch { setError("تعذر تحميل العقد. حاول تاني."); }
  };

  const pick = async (list: FileList | null) => {
    const files = list ? Array.from(list) : [];
    if (!files.length || busy) return;
    setError(""); setDone("");
    setBusy(true);
    try {
      const file = await prepareContractFile(files);
      await uploadMerchantContract(file);
      setDone("وصلنا العقد واتحفظ عندنا. هنراجعه ونبلغك بالاعتماد.");
      onUploaded?.();
    } catch (problem) { setError(problem instanceof Error ? problem.message : "تعذر رفع العقد. اتأكد من الإنترنت وحاول تاني."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
    // Refreshing the list is separate: a slow list never turns a successful upload into an error.
    void Promise.resolve(resource.reload()).catch(() => undefined);
  };

  return <section className="space-y-5 rounded-xl border-2 border-primary/30 bg-card p-4" aria-labelledby="contract-upload-title">
    <h2 id="contract-upload-title" className="text-lg font-extrabold">{tx("توقيع العقد ورفعه")}</h2>
    {showSteps && <ol className="space-y-3 text-sm leading-7">
      <li className="flex gap-3"><Download className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("١. حمّل العقد")}</b> — {tx("ملف PDF جاهز للطباعة فيه كل البنود.")}</span></li>
      <li className="flex gap-3"><Printer className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٢. اطبعه واملا بياناتك")}</b> — {tx("اكتب بخط واضح في الفراغات: اسم المنشأة، السجل التجاري، الرقم الضريبي، العنوان، اسم الممثل وصفته.")}</span></li>
      <li className="flex gap-3"><PenLine className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٣. وقّع واختم")}</b> — {tx("وقّع على كل صفحة في المكان المخصص، واكتب التاريخ، وحط ختم المنشأة لو موجود.")}</span></li>
      <li className="flex gap-3"><Upload className="mt-1 size-5 shrink-0 text-primary" /><span><b>{tx("٤. ارفعه هنا")}</b> — {tx("صوّر كل صفحات العقد واختار الصور كلها مرة واحدة، أو ارفع ملف PDF واحد. التطبيق بيصغّر الصور تلقائيًا.")}</span></li>
    </ol>}
    <p className="rounded-md bg-brand-accent/25 p-3 text-sm leading-7">{tx("مهم: العقد مش بيتملى جوه التطبيق. لازم تطبع الملف وتملاه بإيدك وتوقّعه، وبعدين ترفع النسخة الموقّعة هنا. العقد بيبقى ساري بعد ما فريق أهو يراجعه ويعتمده.")}</p>
    <div className="flex flex-wrap gap-3">
      <Button type="button" variant="outline" onClick={download}><Download />{tx("تحميل العقد PDF")}</Button>
      <Button type="button" onClick={() => input.current?.click()} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}{busy ? tx("جاري الرفع…") : tx("رفع العقد الموقّع")}</Button>
      <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" multiple className="hidden" aria-label={tx("ملف العقد الموقّع")} onChange={(e) => void pick(e.target.files)} />
    </div>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{te(error)}</p>}
    {resource.error && !done && <div role="alert" className="text-sm text-destructive">{te(resource.error)} <Button variant="outline" onClick={() => resource.reload()}>{tx("إعادة المحاولة")}</Button></div>}
    {done && <p role="status" className="text-sm font-semibold text-primary">{tx(done)}</p>}
    {showUploads && uploads && uploads.length > 0 && <div className="space-y-2"><h3 className="text-sm font-bold">{tx("الملفات اللي رفعتها")}</h3>
      <ul className="divide-y divide-border">{uploads.map((u) => <li key={u.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-2">
        <FileCheck2 className="size-5 shrink-0 text-primary" />
        <div className="min-w-0"><p className="truncate text-sm font-semibold" dir="auto">{u.title}</p><p className="text-xs text-muted-foreground">{tx(contractStatusLabel(u.status))}{u.updatedAt ? ` · ${new Date(u.updatedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}` : ""}</p>{u.rejectionReason && <p className="text-sm text-destructive" dir="auto">{u.rejectionReason}</p>}</div>
      </li>)}</ul></div>}
  </section>;
}
