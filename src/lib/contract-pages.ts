import { MAX_CONTRACT_BYTES } from "./contract-upload";

/** Longest side keeps signatures and stamps legible while cutting camera photos to a few hundred KB. */
const MAX_SIDE = 2000;
const QUALITY = 0.82;

async function shrink(file: File): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("تعذر تجهيز صور العقد. حاول تاني.");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", QUALITY));
  if (!blob) throw new Error("تعذر تجهيز صور العقد. حاول تاني.");
  return new Uint8Array(await blob.arrayBuffer());
}

/** Turns one PDF or several page photos into a single upload: photos are compressed and joined into one PDF, one page each. */
export async function prepareContractFile(files: File[]): Promise<File> {
  if (files.length === 0) throw new Error("اختار ملف العقد.");
  const pdfs = files.filter((f) => f.type === "application/pdf");
  if (pdfs.length) {
    if (files.length > 1) throw new Error("ارفع ملف PDF واحد، أو اختار صور الصفحات بس.");
    return files[0]!;
  }
  if (files.length > 20) throw new Error("أقصى عدد 20 صورة للعقد.");
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (const f of files) {
    const img = await doc.embedJpg(await shrink(f));
    doc.addPage([img.width, img.height]).drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  const bytes = await doc.save();
  if (bytes.byteLength > MAX_CONTRACT_BYTES) throw new Error("حجم الصور كبير. قلّل عدد الصفحات أو صوّر تاني.");
  return new File([bytes as BlobPart], "AHO-Partner-Contract-signed.pdf", { type: "application/pdf" });
}
