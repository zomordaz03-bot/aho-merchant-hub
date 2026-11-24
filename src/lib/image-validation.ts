export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export function imageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) return "image/png";
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}
/** Defense in depth only: the receiving server must independently decode and validate. */
export async function prepareImage(file: File): Promise<{ data: string; contentType: string; fileName: string }> {
  if (!file.size || file.size > MAX_IMAGE_BYTES) throw new Error("اختار صورة أقل من ٨ ميجا.");
  const type = imageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!type || (file.type && file.type !== type)) throw new Error("الملف مش صورة صالحة. استخدم JPEG أو PNG أو WebP.");
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error("تعذر قراءة الصورة. اختار صورة سليمة."); }
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 20_000_000) throw new Error("أبعاد الصورة كبيرة جدًا.");
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * ratio); canvas.height = Math.round(bitmap.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("تعذر تجهيز الصورة.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const contentType = type === "image/png" ? type : "image/jpeg";
    const data = canvas.toDataURL(contentType, 0.9);
    if (data.length > MAX_IMAGE_BYTES * 4 / 3 + 100) throw new Error("الصورة كبيرة جدًا بعد تجهيزها.");
    return { data, contentType, fileName: `image.${contentType === "image/png" ? "png" : "jpg"}` };
  } finally { bitmap.close(); }
}