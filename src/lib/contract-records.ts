import { z } from "zod";

const status = z.enum(["pending_signature", "merchant_signed", "completed", "declined", "expired", "cancelled"]);
const record = z.object({
  id: z.string().min(1), title: z.string().min(1), version: z.string().min(1),
  status, updatedAt: z.string().datetime({ offset: true }),
  documentHash: z.string().regex(/^[a-f0-9]{64}$/i),
  merchantSignedAt: z.string().datetime({ offset: true }).nullable(),
  platformSignedAt: z.string().datetime({ offset: true }).nullable(),
}).superRefine((value, ctx) => {
  if (["merchant_signed", "completed"].includes(value.status) && !value.merchantSignedAt)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing merchant signature evidence" });
  if (value.status === "completed" && !value.platformSignedAt)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing platform signature evidence" });
});
export type ContractRecord = z.infer<typeof record>;
export function parseContractRecords(input: unknown): ContractRecord[] {
  const result = z.array(record).safeParse(input);
  if (!result.success) throw new Error("رد ملفات العقود غير صالح. لم يتم تأكيد أي توقيع.");
  return result.data;
}
export function contractStatusLabel(value: ContractRecord["status"]) {
  return { pending_signature: "بانتظار توقيعك", merchant_signed: "وقّع التاجر؛ بانتظار المنصة", completed: "اكتمل توقيع الطرفين", declined: "مرفوض", expired: "انتهت دعوة التوقيع", cancelled: "ملغى" }[value];
}