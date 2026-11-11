import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { storeApi, SessionExpired } from "@/lib/api";

export function useStoreData<T>(path: string) {
  const navigate = useNavigate();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await storeApi<T>(path)); }
    catch (e) {
      if (e instanceof SessionExpired) { navigate({ to: "/login", replace: true }); return; }
      setError(typeof navigator !== "undefined" && !navigator.onLine ? "مفيش اتصال بالإنترنت. اتأكد من الشبكة وحاول تاني." : (e as Error).message);
    } finally { setLoading(false); }
  }, [path, navigate]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, loading, reload: load };
}
