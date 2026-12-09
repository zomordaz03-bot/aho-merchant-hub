import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { addOnsText, parseAddOns } from "@/lib/merchant-extras";
import { createProduct, deleteProduct, productPayload, updateProduct, uploadProductImage, type Product } from "@/lib/api";
import { type StoreCategory } from "@/lib/category-records";
import { productCategory } from "@/lib/merchant-catalog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ProductForm({ product, open, onOpenChange, onSaved, categories = [], defaultCategory = "" }: { product: Product | null; open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void; categories?: StoreCategory[]; defaultCategory?: string }) {
  const { tx, te, lang } = useI18n();
  const init = () => ({ name: product?.name ?? "", price: product ? String(product.price / 100) : "", category: "", categoryId: product?.categoryId ?? categories.find((c) => c.name === (product?.category ?? defaultCategory))?.id ?? "", description: product?.description ?? "", isAvailable: product?.isAvailable !== false, image: product?.image || product?.images?.[0] || "", addOns: addOnsText(product?.addOns) });
  const [f, setF] = useState(init);
  const [key, setKey] = useState<string | null>(null);
  const k = product?._id ?? `new:${defaultCategory}`;
  if (open && key !== k) { setKey(k); setF(init()); }
  if (!open && key !== null) setKey(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }));

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...productPayload(f), ...productCategory(categories, f.categoryId), addOns: parseAddOns(f.addOns) };
      if (product) await updateProduct(product._id, body); else await createProduct(body);
      toast.success(product ? tx("اتحفظ التعديل.") : tx("المنتج اتضاف."));
      onOpenChange(false); onSaved();
    } catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!product || !confirm(lang === "en" ? `Delete “${product.name}”?` : `متأكد إنك عايز تحذف «${product.name}»؟`)) return;
    setBusy(true);
    try { await deleteProduct(product._id); toast.success(tx("المنتج اتحذف.")); onOpenChange(false); onSaved(); }
    catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); }
  };
  const pick = async (file?: File) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { toast.error(tx("الصورة أكبر من 3 ميجا.")); return; }
    setBusy(true);
    try { set({ image: await uploadProductImage(file) }); toast.success(tx("الصورة اترفعت.")); }
    catch (e) { toast.error(te((e as Error).message)); } finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl" dir={lang === "en" ? "ltr" : "rtl"}>
        <SheetHeader><SheetTitle>{product ? tx("تعديل المنتج") : tx("إضافة منتج جديد")}</SheetTitle></SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-border p-3">
            {f.image ? <img src={f.image} alt="" className="size-16 rounded-xl object-cover" /> : <span className="grid size-16 place-items-center rounded-xl bg-muted text-primary"><ImagePlus /></span>}
            <span className="text-sm font-bold">{f.image ? tx("تغيير الصورة") : tx("إضافة صورة")}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <div className="space-y-1.5"><Label htmlFor="pn">{tx("اسم المنتج")}</Label><Input id="pn" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={tx("مثال: برجر كلاسيك")} /></div>
          <div className="space-y-1.5"><Label htmlFor="pp">{tx("السعر (جنيه)")}</Label><Input id="pp" inputMode="decimal" value={f.price} onChange={(e) => set({ price: e.target.value })} placeholder="85" /></div>
          <div className="space-y-1.5"><Label htmlFor="pc">{tx("القسم")}</Label><Select value={f.categoryId || "none"} onValueChange={(id) => set({ categoryId: id === "none" ? "" : id })}><SelectTrigger id="pc" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">{tx("بدون قسم")}</SelectItem>{categories.filter((c) => c.isActive).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="pd">{tx("الوصف")}</Label><Textarea id="pd" value={f.description} onChange={(e) => set({ description: e.target.value })} rows={3} /></div>
          <div className="space-y-1.5"><Label htmlFor="pa">{tx("الإضافات والأحجام (سطر لكل إضافة: الاسم - السعر)")}</Label><Textarea id="pa" value={f.addOns} onChange={(e) => set({ addOns: e.target.value })} rows={3} placeholder={tx("حجم كبير - 20 جبنة زيادة - 10 بدون بصل")} /></div>
          <label className="flex items-center justify-between rounded-2xl bg-muted/50 p-3 font-bold">{tx("متاح للبيع")}<Switch checked={f.isAvailable} onCheckedChange={(v) => set({ isAvailable: v })} /></label>
          <Button className="h-12 w-full text-base" disabled={busy} onClick={save}>{busy ? tx("جاري الحفظ...") : product ? tx("حفظ التعديل") : tx("إضافة المنتج")}</Button>
          {product && <Button variant="ghost" className="h-11 w-full text-destructive" disabled={busy} onClick={remove}><Trash2 /> {tx("حذف المنتج")}</Button>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
