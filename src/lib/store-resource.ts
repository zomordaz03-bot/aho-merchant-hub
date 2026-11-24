import { storeApi } from "./api";
import { ApiError } from "./api-error";
type Snapshot = { data: unknown; error: Error | null; loading: boolean };
type Resource = { snapshot: Snapshot; listeners: Set<(s: Snapshot) => void>; timer?: ReturnType<typeof setTimeout>; promise?: Promise<void>; failures: number; generation: number };
const resources = new Map<string, Resource>();
let paused = false;
let generation = 0;
export function setResourcesPaused(value: boolean) {
  paused = value;
  if (!value) for (const [path, r] of resources) if (r.listeners.size) void refreshResource(path);
}
export function clearResources() {
  generation++;
  for (const r of resources.values()) {
    clearTimeout(r.timer);
    r.snapshot = { data: null, error: null, loading: false };
    r.listeners.forEach((f) => f(r.snapshot));
  }
  resources.clear();
}
function resource(path: string) {
  let r = resources.get(path);
  if (!r) { r = { snapshot: { data: null, error: null, loading: true }, listeners: new Set(), failures: 0, generation }; resources.set(path, r); }
  return r;
}
function active() { return !paused && !document.hidden && navigator.onLine; }
function interval(path: string) { return path === "/store/orders" ? 15000 : path.endsWith("/tracking") ? 15000 : /^\/store\/orders\//.test(path) ? 20000 : 60000; }
/** One in-flight request and one adaptive timer per resource, shared across screens and alerts. */
export function refreshResource(path: string): Promise<void> {
  const r = resource(path);
  if (r.promise) return r.promise;
  clearTimeout(r.timer);
  r.promise = (async () => {
    if (paused) return;
    if (!navigator.onLine || document.hidden) {
      if (!navigator.onLine) r.snapshot = { ...r.snapshot, loading: false, error: new ApiError("offline", 0, "مفيش اتصال بالإنترنت. البيانات المعروضة من آخر تحديث.") };
      return;
    }
    try {
      const data = await storeApi(path);
      if (r.generation !== generation) return;
      r.snapshot = { data, error: null, loading: false }; r.failures = 0;
    } catch (error) {
      if (r.generation !== generation) return;
      const revoked = error instanceof ApiError && ["session", "permission"].includes(error.kind);
      r.snapshot = { ...r.snapshot, ...(revoked ? { data: null } : {}), error: error instanceof Error ? error : new Error("تعذر تحميل البيانات."), loading: false }; r.failures++;
    }
  })().finally(() => {
    delete r.promise;
    if (r.generation !== generation) return;
    r.listeners.forEach((f) => f(r.snapshot));
    const terminal = r.snapshot.error instanceof ApiError && ["permission", "session", "unavailable"].includes(r.snapshot.error.kind);
    if (r.listeners.size && !terminal) r.timer = setTimeout(() => void refreshResource(path), Math.min(interval(path) * 2 ** r.failures, 120000));
  });
  return r.promise;
}
export function subscribeResource(path: string, listener: (s: Snapshot) => void) {
  const r = resource(path); r.listeners.add(listener); listener(r.snapshot);
  if (!r.timer) void refreshResource(path);
  return () => { r.listeners.delete(listener); if (!r.listeners.size) { clearTimeout(r.timer); delete r.timer; } };
}
if (typeof window !== "undefined") {
  const resume = () => { if (active()) for (const [path, r] of resources) if (r.listeners.size) void refreshResource(path); };
  window.addEventListener("online", resume);
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("merchant-session-cleared", clearResources);
}