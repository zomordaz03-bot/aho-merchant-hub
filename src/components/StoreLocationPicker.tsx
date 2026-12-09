import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Crosshair, LocateFixed, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { currentPosition, DEFAULT_CENTER, type LatLng } from "@/lib/store-location";
import { mapTiles } from "@/lib/map-tiles";

type LeafletMap = import("leaflet").Map;

/** Leaflet loads only in the browser, inside the effect, so SSR never touches window. */
export function MapView({ center, interactive, onMove, mapRef, pinLabel }: { center: LatLng; interactive: boolean; pinLabel?: string; onMove?: (p: LatLng) => void; mapRef?: React.MutableRefObject<LeafletMap | null> }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const move = useRef(onMove); move.current = onMove;
  useEffect(() => {
    let dead = false;
    void (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (dead || !el.current || map.current) return;
      const m = L.map(el.current, { center: [center.lat, center.lng], zoom: 17, zoomControl: interactive, dragging: interactive, touchZoom: interactive, scrollWheelZoom: interactive, doubleClickZoom: interactive, boxZoom: false, keyboard: interactive, attributionControl: true, fadeAnimation: true, zoomAnimation: true, markerZoomAnimation: true });
      const tiles = mapTiles(); L.tileLayer(tiles.url, tiles.options).addTo(m);
      m.on("moveend", () => { const c = m.getCenter(); move.current?.({ lat: c.lat, lng: c.lng }); });
      map.current = m; if (mapRef) mapRef.current = m;
      setTimeout(() => m.invalidateSize(), 50);
    })();
    return () => { dead = true; map.current?.remove(); map.current = null; if (mapRef) mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!interactive) map.current?.setView([center.lat, center.lng], 17); }, [center.lat, center.lng, interactive]);
  return (
    <div className="relative size-full">
      <div ref={el} className="size-full" />
      {pinLabel && <span className="sr-only">{pinLabel}</span>}
      <MapPin aria-hidden className="pointer-events-none absolute start-1/2 top-1/2 z-[500] size-10 -translate-x-1/2 -translate-y-full fill-brand-accent text-brand drop-shadow-lg rtl:translate-x-1/2" />
    </div>
  );
}

export function StoreLocationPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  const { tx, te } = useI18n();
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [draft, setDraft] = useState<LatLng>(value ?? DEFAULT_CENTER);
  const pickerMap = useRef<LeafletMap | null>(null);

  const locate = async (into: "save" | "map") => {
    setLocating(true);
    try {
      const p = await currentPosition();
      if (into === "map") { pickerMap.current?.setView([p.lat, p.lng], 18); setDraft(p); }
      else { onChange(p); toast.success(tx("حددنا موقع المحل. راجعه على الخريطة واضغط حفظ.")); }
      if (p.accuracy > 100) toast.message(tx("دقة الموقع ضعيفة. اتأكد بتحريك الخريطة على باب المحل."));
    } catch (e) { toast.error(te((e as Error).message)); } finally { setLocating(false); }
  };
  const openPicker = () => { setDraft(value ?? DEFAULT_CENTER); setOpen(true); };

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div><h2 className="font-bold">{tx("موقع المحل على الخريطة")}</h2><p className="text-xs text-muted-foreground">{tx("المندوب بيوصل للمحل بالموقع ده، فخليه على باب المحل بالظبط.")}</p></div>
      {value ? (
        <button type="button" onClick={openPicker} aria-label={tx("تعديل الموقع من الخريطة")} className="block h-40 w-full overflow-hidden rounded-xl border border-border">
          <MapView center={value} interactive={false} />
        </button>
      ) : (
        <p className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" />{tx("لسه محددتش موقع المحل.")}</p>
      )}
      {value && <p className="text-sm font-bold text-primary">✓ {tx("موقع المحل متحدد على الخريطة")}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" disabled={locating} onClick={() => locate("save")} className="h-12"><LocateFixed />{locating && !open ? tx("بيحدد...") : tx("موقعي الحالي")}</Button>
        <Button type="button" variant="outline" onClick={openPicker} className="h-12"><MapPin />{tx("اختار من الخريطة")}</Button>
      </div>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={tx("حدد موقع المحل")} className="fixed inset-0 z-[2000] flex flex-col bg-background">
          <header className="safe-top flex items-center gap-2 border-b-4 border-brand-accent bg-brand px-2 py-2 text-brand-foreground">
            <Button variant="ghost" size="icon" aria-label={tx("إغلاق")} onClick={() => setOpen(false)} className="size-11 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"><X /></Button>
            <h2 className="flex-1 text-lg font-bold">{tx("حدد موقع المحل")}</h2>
          </header>
          <p className="bg-accent px-4 py-2 text-center text-sm font-bold text-accent-foreground">{tx("حرّك الخريطة لحد ما الدبوس يبقى على باب المحل")}</p>
          <div className="relative min-h-0 flex-1">
            <MapView center={draft} interactive onMove={setDraft} mapRef={pickerMap} />
            <Button type="button" size="icon" variant="secondary" disabled={locating} onClick={() => locate("map")} aria-label={tx("موقعي الحالي")} className="absolute bottom-4 end-4 z-[600] size-12 rounded-full shadow-lg"><Crosshair /></Button>
          </div>
          <div className="safe-bottom border-t border-border p-4">
            <Button type="button" className="h-12 w-full text-base font-bold" onClick={() => { onChange(draft); setOpen(false); toast.success(tx("اتحدد الموقع. اضغط حفظ بيانات المحل.")); }}>{tx("تأكيد موقع المحل")}</Button>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
