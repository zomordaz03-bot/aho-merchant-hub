/** Client-safe rules for signed contract uploads (shared by browser and server). */
export const CONTRACT_PDF_PATH = "/contracts/aho-merchant-contract.pdf";
export const MAX_CONTRACT_BYTES = 10 * 1024 * 1024;
export const CONTRACT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export type ContractUpload = { id: string; fileName: string; sizeBytes: number; status: "under_review" | "approved" | "rejected"; createdAt: string };

/** Checks the real file signature, not just the name, so renamed files are refused. */
export function sniffContractType(bytes: Uint8Array): (typeof CONTRACT_TYPES)[number] | null {
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return "application/pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  return null;
}
export function contractFileProblem(size: number, bytes: Uint8Array): string | null {
  if (size <= 0) return "الملف فاضي.";
  if (size > MAX_CONTRACT_BYTES) return "حجم الملف أكبر من 10 ميجا.";
  if (!sniffContractType(bytes)) return "ارفع العقد بصيغة PDF أو صورة JPG/PNG.";
  return null;
}
export const uploadStatusLabel = (s: ContractUpload["status"]) =>
  ({ under_review: "تم الاستلام — قيد المراجعة", approved: "تم اعتماد العقد", rejected: "مرفوض — ارفع نسخة صحيحة" })[s];
