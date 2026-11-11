import { createFileRoute } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StoreScreen, Empty } from "@/components/StoreScreen";
import { useStoreData } from "@/hooks/use-store-data";
import { egp, type Product } from "@/lib/api";
import { scanBarcode, isNative } from "@/lib/native";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ title: "المنتجات — أهو للتجار" }, { name: "description", content: "منتجات محلك على أهو." }, { property: "og:title", content: "المنتجات — أهو للتجار" }, { property: "og:description", content: "منتجات محلك على أهو." }] }),
  component: Page,
});
function Page() {
  const { t } = useI18n();
  const { data, loading, error, reload } = useStoreData<Product[]>("/store/products");
  const onScan = async () => {
    if (!isNative()) { toast(t("scanOnlyApp")); return; }
    const code = await scanBarcode();
    if (code) toast.success(`${t("scanned")}: ${code}`);
  };
  return (
    <StoreScreen title={t("products")} loading={loading} error={error} onReload={reload}
      action={<Button variant="ghost" size="icon" className="size-11" aria-label={t("scan")} onClick={onScan}><ScanLine /></Button>}>
      {!data?.length ? <Empty text="مفيش منتجات لسه." /> : (
        <div className="space-y-3">
          {data.map((x) => (
            <article key={x._id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
              {(x.image || x.images?.[0]) && <img src={x.image || x.images?.[0]} alt={x.name} className="size-16 rounded-xl object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{x.name}</p>
                {x.category && <p className="text-xs text-muted-foreground">{x.category}</p>}
                <p className="mt-1 font-extrabold text-primary">{egp(x.price)}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${x.isAvailable === false ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>{x.isAvailable === false ? "مش متاح" : "متاح"}</span>
            </article>
          ))}
        </div>
      )}
    </StoreScreen>
  );
}
