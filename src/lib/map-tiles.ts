import type { LatLng } from "./store-location";

/** Smooth panning: keep extra surrounding tiles loaded and fetch while moving, not only after. */
const SMOOTH = { keepBuffer: 6, updateWhenIdle: false, updateWhenZooming: false, crossOrigin: true } as const;

/** Automatic fallback map tiles: OpenStreetMap so maps never go blank when Google Maps is unavailable. */
export type TileSource = { url: string; options: { maxZoom: number; tileSize?: number; zoomOffset?: number; attribution: string; keepBuffer: number; updateWhenIdle: boolean; updateWhenZooming: boolean; crossOrigin: boolean } };

export function mapTiles(): TileSource {
  return { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", options: { maxZoom: 19, attribution: "© OpenStreetMap contributors", ...SMOOTH } };
}

const CALLBACK_NAME = "__ahoGmapsReady";

/** Builds the async Google Maps JavaScript API script URL with tracking channel and locale. */
export function googleMapsScriptUrl(
  lang: "ar" | "en" = "ar",
  key: string | undefined = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined,
  channel: string | undefined = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] as string | undefined,
): string | null {
  const cleanKey = key?.trim();
  if (!cleanKey) return null;
  const p = new URLSearchParams({ key: cleanKey, loading: "async", callback: CALLBACK_NAME, language: lang, region: "EG" });
  if (channel?.trim()) p.set("channel", channel.trim());
  return `https://maps.googleapis.com/maps/api/js?${p.toString()}`;
}

type GoogleMapsWindow = Window & {
  google?: { maps?: Record<string, unknown> };
  gm_authFailure?: () => void;
  [CALLBACK_NAME]?: () => void;
};

let gmapsPromise: Promise<Record<string, unknown>> | null = null;
let gmapsAuthFailed = false;
const authFailListeners = new Set<() => void>();

/** Subscribe to Google Maps runtime auth failures (e.g. RefererNotAllowedMapError) to switch to OpenStreetMap. */
export function onGoogleMapsAuthFailure(cb: () => void): () => void {
  if (gmapsAuthFailed) { cb(); return () => {}; }
  authFailListeners.add(cb);
  return () => { authFailListeners.delete(cb); };
}

/** Loads Google Maps JS API asynchronously once; rejects if key is missing, script fails, or auth fails. */
export function loadGoogleMaps(lang: "ar" | "en" = "ar"): Promise<Record<string, unknown>> {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));
  if (gmapsAuthFailed) return Promise.reject(new Error("Google Maps auth failed"));
  const w = window as GoogleMapsWindow;
  if (w.google?.maps && typeof w.google.maps["Map"] === "function") return Promise.resolve(w.google.maps);
  if (gmapsPromise) return gmapsPromise;

  const url = googleMapsScriptUrl(lang);
  if (!url) return Promise.reject(new Error("Google Maps browser key missing"));

  gmapsPromise = new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => { gmapsPromise = null; reject(new Error("Google Maps load timeout")); }, 8000);
    const prevAuthFail = w.gm_authFailure;
    w.gm_authFailure = () => {
      gmapsAuthFailed = true;
      window.clearTimeout(timer);
      gmapsPromise = null;
      authFailListeners.forEach((fn) => fn());
      prevAuthFail?.();
      reject(new Error("Google Maps auth failed"));
    };
    w[CALLBACK_NAME] = () => {
      window.clearTimeout(timer);
      if (gmapsAuthFailed || !w.google?.maps) { gmapsPromise = null; reject(new Error("Google Maps unavailable")); return; }
      resolve(w.google.maps);
    };
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.defer = true;
    script.onerror = () => { window.clearTimeout(timer); gmapsPromise = null; reject(new Error("Google Maps script failed")); };
    document.head.appendChild(script);
  });
  return gmapsPromise;
}

/** Decodes a Google Encoded Polyline string into LatLng points. */
export function decodePolyline(encoded: string): LatLng[] {
  const pts: LatLng[] = [];
  let idx = 0, lat = 0, lng = 0;
  while (idx < encoded.length) {
    let b = 0, shift = 0, res = 0;
    do { b = encoded.charCodeAt(idx++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && idx < encoded.length);
    lat += (res & 1) ? ~(res >> 1) : (res >> 1);
    shift = 0; res = 0;
    do { b = encoded.charCodeAt(idx++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && idx < encoded.length);
    lng += (res & 1) ? ~(res >> 1) : (res >> 1);
    pts.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return pts;
}
