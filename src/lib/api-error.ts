export type ErrorKind = "offline" | "timeout" | "session" | "permission" | "unavailable" | "server" | "validation";
export class ApiError extends Error {
  constructor(public kind: ErrorKind, public status: number, message: string) { super(message); }
}
export function responseError(status: number): ApiError {
  if (status === 401) return new ApiError("session", status, "الجلسة انتهت. سجّل دخولك تاني.");
  if (status === 403) return new ApiError("permission", status, "مش مسموح لحسابك بالإجراء ده. تواصل مع الدعم.");
  if (status === 404 || status === 501) return new ApiError("unavailable", status, "الخدمة غير متاحة حاليًا.");
  if (status === 429) return new ApiError("server", status, "طلبات كتير. استنى شوية وحاول تاني.");
  if (status >= 500) return new ApiError("server", status, "في مشكلة في الخدمة حاليًا. حاول تاني بعد شوية.");
  return new ApiError("validation", status, "تعذر تنفيذ الطلب. راجع البيانات وحاول تاني.");
}
export async function timedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.body instanceof FormData ? 90000 : 20000); // file uploads need longer on slow mobile data
  try { return await fetch(url, { ...init, signal: init.signal ? AbortSignal.any([init.signal, ctrl.signal]) : ctrl.signal }); }
  catch (error) {
    throw new ApiError((error as Error).name === "AbortError" ? "timeout" : "offline", 0,
      (error as Error).name === "AbortError" ? "الخدمة اتأخرت في الرد. حاول تاني." : "تعذر الاتصال. راجع الشبكة وحاول تاني.");
  } finally { clearTimeout(timer); }
}