import { storeApi } from "./api";
import { contractFileProblem } from "./contract-upload";
import { parseContractRecords } from "./contract-records";

export async function uploadMerchantContract(file: File) {
  const problem = contractFileProblem(file.size, new Uint8Array(await file.slice(0, 8).arrayBuffer()));
  if (problem) throw new Error(problem);
  const form = new FormData();
  form.set("file", file); form.set("title", "عقد تعاون التاجر"); form.set("version", "1.0");
  // No signedAt: selecting a file is not verified signature evidence.
  const response = await storeApi<unknown>("/store/contracts/upload", { method: "POST", body: form });
  const rows = parseContractRecords([response]);
  const record = rows[0];
  if (!record || record.status !== "under_review") throw new Error("تعذر تأكيد استلام العقد للمراجعة. راجع ملفات التاجر قبل إعادة الرفع.");
  return record;
}