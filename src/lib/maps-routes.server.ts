import type { LatLng } from "./store-location";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps/routes/directions/v2:computeRoutes";
const DIRECT_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";
const FIELD_MASK = "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline";
const CACHE_TTL_MS = 30_000;

export type ComputedRoute = {
  distanceMeters: number;
  durationSeconds: number;
  encodedPolyline: string;
};

const cache = new Map<string, { value: ComputedRoute; exp: number }>();

/** Parses Google Routes duration strings like "12.5s" to seconds without rounding. */
export function parseDurationSeconds(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const m = /^(\d+(?:\.\d+)?)s$/.exec(raw.trim());
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function cacheKey(a: LatLng, b: LatLng) {
  const r = (n: number) => Math.round(n * 1e4) / 1e4;
  return `${r(a.lat)},${r(a.lng)}>${r(b.lat)},${r(b.lng)}`;
}

export async function computeGoogleRoute(origin: LatLng, destination: LatLng): Promise<ComputedRoute> {
  const key = cacheKey(origin, destination);
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;

  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectorKey = process.env["GOOGLE_MAPS_API_KEY"];
  const directKey = process.env["GOOGLE_API_KEY"];

  let url: string;
  const headers: Record<string, string> = { "Content-Type": "application/json", "X-Goog-FieldMask": FIELD_MASK };
  if (lovableKey && connectorKey) {
    url = GATEWAY_URL;
    headers["Authorization"] = `Bearer ${lovableKey}`;
    headers["X-Connection-Api-Key"] = connectorKey;
  } else if (directKey) {
    url = DIRECT_URL;
    headers["X-Goog-Api-Key"] = directKey;
  } else {
    throw new Error("خدمة مسارات Google غير مهيأة على السيرفر.");
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    redirect: "manual",
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
      destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
    }),
  });

  if (res.status === 403) {
    let details: Array<{ reason?: string }> = [];
    try { details = ((await res.json()) as { error?: { details?: Array<{ reason?: string }> } })?.error?.details ?? []; } catch { /* ignore */ }
    const reason = details.find((d) => d.reason)?.reason;
    if (reason === "API_KEY_HTTP_REFERRER_BLOCKED") {
      throw new Error('Google Maps server key is referrer-restricted. In Google Cloud Console, set the server key\'s application restrictions to "None" or "IP addresses".');
    }
    if (reason === "API_KEY_SERVICE_BLOCKED") {
      throw new Error("Google Maps server key does not allow Routes API. In Google Cloud Console, add Routes API to the server key's allowed-APIs list.");
    }
    throw new Error("Google Maps request was denied (403). Check the server key's restrictions in Google Cloud Console.");
  }
  if (!res.ok) {
    const text = await res.text();
    console.error(`Google Routes failed [${res.status}]: ${text}`);
    throw new Error("تعذر حساب المسار من Google الآن.");
  }

  const body = (await res.json()) as { routes?: Array<{ distanceMeters?: number; duration?: string; polyline?: { encodedPolyline?: string } }> };
  const first = body.routes?.[0];
  if (!first) throw new Error("لم يتوفر مسار بين الموقعين.");
  const durationSeconds = parseDurationSeconds(first.duration);
  const encodedPolyline = first.polyline?.encodedPolyline;
  if (durationSeconds === null || typeof encodedPolyline !== "string" || !encodedPolyline) {
    throw new Error("بيانات المسار غير مكتملة.");
  }
  const distanceMeters = typeof first.distanceMeters === "number" && Number.isFinite(first.distanceMeters) ? first.distanceMeters : 0;
  const value: ComputedRoute = { distanceMeters, durationSeconds, encodedPolyline };

  if (cache.size > 200) cache.clear();
  cache.set(key, { value, exp: Date.now() + CACHE_TTL_MS });
  return value;
}