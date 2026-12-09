import { z } from "zod";

const status = z.enum(["under_review", "approved", "rejected", "pending_signature", "merchant_signed", "completed", "declined", "expired", "cancelled"]);
const record = z.object({
  id: z.string().min(1), title: z.string().min(1), version: z.string().min(1),
  status, updatedAt: z.string().datetime({ offset: true }).nullish(),
  documentHash: z.string().regex(/^[a-f0-9]{64}$/i).nullish(),
  signedAt: z.string().datetime({ offset: true }).nullish(),
  fileUrl: z.string().url().refine((url) => new URL(url).protocol === "https:").nullish(),
  rejectionReason: z.string().nullish(),
  merchantSignedAt: z.string().datetime({ offset: true }).nullish(),
  platformSignedAt: z.string().datetime({ offset: true }).nullish(),
}).superRefine((value, ctx) => {
  if (["merchant_signed", "completed"].includes(value.status) && !value.merchantSignedAt)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing merchant signature evidence" });
  if (value.status === "completed" && !value.platformSignedAt)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing platform signature evidence" });
  if (["merchant_signed", "completed"].includes(value.status) && !value.documentHash)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing signed document hash" });
});
export type ContractRecord = z.infer<typeof record>;
export function parseContractRecords(input: unknown): ContractRecord[] {
  const rows = typeof input === "object" && input !== null && !Array.isArray(input) ? Reflect.get(input, "items") : input;
  const result = z.array(record).safeParse(rows);
  if (!result.success) throw new Error("رد ملفات العقود غير صالح. لم يتم تأكيد أي توقيع.");
  return result.data;
}
export function contractStatusLabel(value: ContractRecord["status"]) {
  return { under_review: "تم الاستلام — قيد المراجعة", approved: "تم اعتماد العقد", rejected: "مرفوض — ارفع نسخة صحيحة", pending_signature: "بانتظار توقيعك", merchant_signed: "وقّع التاجر؛ بانتظار المنصة", completed: "اكتمل توقيع الطرفين", declined: "مرفوض", expired: "انتهت دعوة التوقيع", cancelled: "ملغى" }[value];
}