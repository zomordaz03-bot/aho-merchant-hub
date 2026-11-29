import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { contractFileProblem, sniffContractType, type ContractUpload } from "./contract-upload";
import { verifyMerchant } from "./contract-upload.server";

const token = z.string().min(20).max(4096);

export const uploadSignedContract = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("طلب غير صالح");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("اختار ملف العقد");
    return { token: token.parse(d.get("token")), file };
  })
  .handler(async ({ data }): Promise<{ ok: true; upload: ContractUpload } | { ok: false; message: string }> => {
    try {
      const merchantId = await verifyMerchant(data.token);
      const bytes = new Uint8Array(await data.file.arrayBuffer());
      const problem = contractFileProblem(bytes.byteLength, bytes);
      if (problem) return { ok: false, message: problem };
      const mime = sniffContractType(bytes)!;
      const ext = mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : "jpg";
      const sha = Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex");
      const path = `${merchantId}/${Date.now()}-${sha.slice(0, 12)}.${ext}`;
      const fileName = (data.file.name || `contract.${ext}`).replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const up = await supabaseAdmin.storage.from("merchant-contracts").upload(path, bytes, { contentType: mime, upsert: false });
      if (up.error) { console.error("contract upload", up.error.message); return { ok: false, message: "تعذر حفظ الملف. حاول مرة تانية." }; }
      const row = await supabaseAdmin.from("merchant_contract_uploads").insert({ merchant_id: merchantId, file_path: path, file_name: fileName, mime_type: mime, size_bytes: bytes.byteLength, sha256: sha }).select("id, file_name, size_bytes, status, created_at").single();
      if (row.error) { console.error("contract record", row.error.message); await supabaseAdmin.storage.from("merchant-contracts").remove([path]); return { ok: false, message: "تعذر حفظ الملف. حاول مرة تانية." }; }
      return { ok: true, upload: { id: row.data.id, fileName: row.data.file_name, sizeBytes: row.data.size_bytes, status: row.data.status as ContractUpload["status"], createdAt: row.data.created_at } };
    } catch (e) {
      return { ok: false, message: e instanceof Error && /[\u0600-\u06FF]/.test(e.message) ? e.message : "تعذر رفع العقد. حاول مرة تانية." };
    }
  });

export const listContractUploads = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true; uploads: ContractUpload[] } | { ok: false; message: string }> => {
    try {
      const merchantId = await verifyMerchant(data.token);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const r = await supabaseAdmin.from("merchant_contract_uploads").select("id, file_name, size_bytes, status, created_at").eq("merchant_id", merchantId).order("created_at", { ascending: false }).limit(20);
      if (r.error) return { ok: false, message: "تعذر تحميل ملفاتك." };
      return { ok: true, uploads: r.data.map((x) => ({ id: x.id, fileName: x.file_name, sizeBytes: x.size_bytes, status: x.status as ContractUpload["status"], createdAt: x.created_at })) };
    } catch (e) {
      return { ok: false, message: e instanceof Error && /[\u0600-\u06FF]/.test(e.message) ? e.message : "تعذر تحميل ملفاتك." };
    }
  });
