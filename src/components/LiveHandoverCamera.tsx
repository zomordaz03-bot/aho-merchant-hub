import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { useI18n } from "@/lib/i18n";
import { openLiveCamera } from "@/lib/order-fulfillment";
import { toast } from "sonner";

export function LiveHandoverCamera({ disabled, onPhoto }: { disabled: boolean; onPhoto: (file: File) => Promise<void> }) {
  const { tx, lang, te } = useI18n();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!open) return;
    let disposed = false;
    let stream: MediaStream | undefined;
    setReady(false); setError("");
    void (async () => {
      try {
        stream = await openLiveCamera();
        if (disposed) { stream.getTracks().forEach((track) => track.stop()); return; }
        if (video.current) { video.current.srcObject = stream; await video.current.play(); }
      } catch { if (!disposed) setError(tx("تعذر فتح الكاميرا. اسمح باستخدامها وحاول تاني.")); }
    })();
    return () => { disposed = true; stream?.getTracks().forEach((track) => track.stop()); };
  }, [open, lang]);
  const start = () => {
    if (disabled || taking) return;
    setOpen(true);
  };
  const capture = async () => {
    if (!ready || taking || disabled || !video.current) return;
    const frame = video.current;
    const canvas = document.createElement("canvas");
    canvas.width = frame.videoWidth; canvas.height = frame.videoHeight;
    const context = canvas.getContext("2d");
    if (!context || !canvas.width || !canvas.height) return;
    setTaking(true);
    try {
      context.drawImage(frame, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (!blob) throw new Error();
      setOpen(false);
      await onPhoto(new File([blob], "handover.jpg", { type: "image/jpeg" }));
    } catch { toast.error(tx("تعذر التقاط الصورة.")); }
    finally { setTaking(false); }
  };
  return <>
    <Button disabled={disabled || taking} variant="secondary" className="h-12 w-full font-bold" onClick={start}><Camera />{tx("صوّر وسلّم للمندوب")}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent>
      <DialogTitle>{tx("صورة التسليم للمندوب")}</DialogTitle>
      <DialogDescription>{tx("صوّر الطلب وهو بيتسلّم للمندوب علشان يبقى عندك إثبات.")}</DialogDescription>
      <video ref={video} autoPlay muted playsInline onLoadedData={() => setReady(true)} className="aspect-[4/3] w-full rounded-lg bg-muted object-cover" />
      {error && <p role="alert" className="text-destructive">{te(error)}</p>}
      <Button disabled={!ready || taking || disabled} onClick={capture}><Camera />{tx("التقاط الصورة")}</Button>
    </DialogContent></Dialog>
  </>;
}