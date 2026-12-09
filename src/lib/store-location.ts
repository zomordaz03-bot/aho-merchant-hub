/** Store location helpers. The server stores GeoJSON Point with [lng, lat] order. */
export type LatLng = { lat: number; lng: number };
export type GeoPoint = { type: "Point"; coordinates: [number, number] };

/** Default map center when the store has no location yet (Mansoura). */
export const DEFAULT_CENTER: LatLng = { lat: 31.0409, lng: 31.3785 };

export const isValidLatLng = (p: unknown): p is LatLng => {
  const v = p as LatLng;
  return !!v && Number.isFinite(v.lat) && Number.isFinite(v.lng) && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180 && !(v.lat === 0 && v.lng === 0);
};

export const fromGeo = (g: unknown): LatLng | null => {
  const c = (g as GeoPoint | null)?.coordinates;
  if (!Array.isArray(c) || c.length < 2) return null;
  const p = { lat: Number(c[1]), lng: Number(c[0]) };
  return isValidLatLng(p) ? p : null;
};

export const toGeo = (p: LatLng): GeoPoint => {
  if (!isValidLatLng(p)) throw new Error("الموقع غير صحيح. حدده تاني.");
  const r = (n: number) => Math.round(n * 1e6) / 1e6;
  return { type: "Point", coordinates: [r(p.lng), r(p.lat)] };
};

export const sameSpot = (a: LatLng | null, b: LatLng | null) =>
  !!a && !!b && Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

/** Browser/WebView GPS with a clear Arabic error for each failure. */
export function currentPosition(): Promise<LatLng & { accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { reject(new Error("الجهاز ده مش بيدعم تحديد الموقع.")); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => reject(new Error(e.code === 1 ? "اسمح للتطبيق بالوصول للموقع من إعدادات الموبايل وحاول تاني." : e.code === 3 ? "تحديد الموقع اتأخر. اتأكد إن الـ GPS شغال وحاول تاني." : "مقدرناش نحدد موقعك. شغّل الـ GPS وحاول تاني.")),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });
}
