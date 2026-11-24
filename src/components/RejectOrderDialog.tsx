import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { REJECT_REASONS } from "@/lib/merchant-pro";
export function RejectOrderDialog({ open, onOpenChange, busy, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; busy: boolean; onConfirm: (reason: string) => Promise<void> }) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const valid = reason && (reason !== "سبب تاني" || detail.trim().length >= 2);
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) { onOpenChange(value); if (!value) { setReason(""); setDetail(""); } } }}>
    <DialogContent><DialogHeader><DialogTitle>{t("rejectOrder")}</DialogTitle><DialogDescription>{t("chooseRejectReason")}</DialogDescription></DialogHeader>
      <div role="radiogroup" aria-label={t("rejectReason")} className="space-y-2">{REJECT_REASONS.map((r, index) => <label key={r} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm"><input type="radio" name="rejectReason" disabled={busy} checked={reason === r} onChange={() => setReason(r)} />{t((['reasonStock', 'reasonBusy', 'reasonClosing', 'reasonDistance', 'reasonOther'] as const)[index] ?? 'reasonOther')}</label>)}</div>
      {reason === "سبب تاني" && <textarea aria-label={t("rejectReason")} maxLength={500} value={detail} onChange={(e) => setDetail(e.target.value)} className="min-h-20 rounded-xl border border-input bg-background p-3" />}
      <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t("cancel")}</Button><Button variant="destructive" disabled={busy || !valid} onClick={() => void onConfirm(reason === "سبب تاني" ? detail.trim() : reason)}>{busy ? t("loading") : t("rejectOrder")}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}