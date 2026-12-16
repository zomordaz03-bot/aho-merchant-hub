import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Crosshair, LocateFixed, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { currentPosition, DEFAULT_CENTER, type LatLng } from "@/lib/store-location";
import { loadGoogleMaps, mapTiles, onGoogleMapsAuthFailure } from "@/lib/map-tiles";

export type MapController = { setView: (lat: number, lng: number, zoom?: number) => void };

type MapViewProps = {
  center: LatLng;
  interactive: boolean;
  pinLabel?: string | undefined;
  onMove?: ((p: LatLng) => void) | undefined;
  mapRef?: React.MutableRefObject<MapController | null> | undefined;
  route?: LatLng[] | undefined;
  destination?: LatLng | null | undefined;
};

/** Primary: Google Maps JS API (async, clickableIcons: false); automatic fallback: OpenStreetMap via Leaflet. */
export function MapView({ center, interactive, onMove, mapRef, pinLabel, route, destination }: MapViewProps) {
  const { lang } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const [useOsm, setUseOsm] = useState(false);
  const ctrl = useRef<MapController | null>(null);
  const move = useRef(onMove); move.current = onMove;
  const routeKey = route && route.length > 1 ? `${route.length}:${route[0]?.lat.toFixed(4)}:${route[route.length - 1]?.lat.toFixed(4)}` : "";
  const destKey = destination ? `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}` : "";

  useEffect(() => {
    let dead = false;
    let cleanup: (() => void) | undefined;
    const stopAuthWatch = onGoogleMapsAuthFailure(() => { if (!dead) setUseOsm(true); });

    const mountOsm = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (dead || !el.current) return;
      el.current.innerHTML = "";
      const m = L.map(el.current, { center: [center.lat, center.lng], zoom: 17, zoomControl: interactive, dragging: interactive, touchZoom: interactive, scrollWheelZoom: interactive, doubleClickZoom: interactive, boxZoom: false, keyboard: interactive, attributionControl: true, fadeAnimation: true, zoomAnimation: true, markerZoomAnimation: true });
      const tiles = mapTiles();
      L.tileLayer(tiles.url, tiles.options).addTo(m);
      if (route && route.length > 1) {
        const line = L.polyline(route.map((p) => [p.lat, p.lng] as [number, number]), { color: "#1d4ed8", weight: 5, opacity: 0.9 }).addTo(m);
        m.fitBounds(line.getBounds(), { padding: [24, 24] });
      }
      if (destination) L.circleMarker([destination.lat, destination.lng], { radius: 8, color: "#1d4ed8", fillColor: "#FF9500", fillOpacity: 1, weight: 2 }).addTo(m);
      m.on("moveend", () => { const c = m.getCenter(); move.current?.({ lat: c.lat, lng: c.lng }); });
      const c: MapController = { setView: (lat, lng, z = 17) => { m.setView([lat, lng], z); } };
      ctrl.current = c; if (mapRef) mapRef.current = c;
      setTimeout(() => m.invalidateSize(), 50);
      cleanup = () => { m.remove(); };
    };

    void (async () => {
      if (useOsm) { await mountOsm(); return; }
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gm = (await loadGoogleMaps(lang)) as any;
        if (dead || !el.current) return;
        el.current.innerHTML = "";
        const gmap = new gm.Map(el.current, {
          center: { lat: center.lat, lng: center.lng },
          zoom: 17,
          clickableIcons: false,
          disableDefaultUI: !interactive,
          zoomControl: interactive,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
          gestureHandling: interactive ? "greedy" : "none",
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
        });
        if (!interactive) new gm.Marker({ position: { lat: center.lat, lng: center.lng }, map: gmap });
        if (destination) new gm.Marker({ position: { lat: destination.lat, lng: destination.lng }, map: gmap });
        if (route && route.length > 1) {
          new gm.Polyline({ path: route, map: gmap, strokeColor: "#1d4ed8", strokeOpacity: 0.9, strokeWeight: 5 });
          const bounds = new gm.LatLngBounds();
          route.forEach((p) => bounds.extend(p));
          if (destination) bounds.extend(destination);
          gmap.fitBounds(bounds, 24);
        }
        const idleListener = gmap.addListener("idle", () => {
          const pos = gmap.getCenter();
          if (pos) move.current?.({ lat: pos.lat(), lng: pos.lng() });
        });
        const c: MapController = { setView: (lat, lng, z = 17) => { gmap.setCenter({ lat, lng }); gmap.setZoom(z); } };
        ctrl.current = c; if (mapRef) mapRef.current = c;
        cleanup = () => { idleListener?.remove?.(); };
      } catch {
        if (!dead) setUseOsm(true);
      }
    })();

    return () => { dead = true; stopAuthWatch(); cleanup?.(); ctrl.current = null; if (mapRef) mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useOsm, lang, routeKey, destKey]);

  useEffect(() => { if (!interactive && !routeKey) ctrl.current?.setView(center.lat, center.lng, 17); }, [center.lat, center.lng, interactive, routeKey]);

  return (
    <div className="relative size-full">
      <div ref={el} className="size-full" />
      {pinLabel && <span className="sr-only">{pinLabel}</span>}
      {(interactive || useOsm) && !routeKey && <MapPin aria-hidden className="pointer-events-none absolute start-1/2 top-1/2 z-[500] size-10 -translate-x-1/2 -translate-y-full fill-brand-accent text-brand drop-shadow-lg rtl:translate-x-1/2" />}
    </div>
  );
}

export function StoreLocationPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  const { tx, te } = useI18n();
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [draft, setDraft] = useState<LatLng>(value ?? DEFAULT_CENTER);
  const pickerMap = useRef<MapController | null>(null);

  const locate = async (into: "save" | "map") => {
    setLocating(true);
    try {
      const p = await currentPosition();
      if (into === "map") { pickerMap.current?.setView(p.lat, p.lng, 18); setDraft(p); }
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
