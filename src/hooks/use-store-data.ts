import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { SessionExpired } from "@/lib/api";
import { subscribeResource, refreshResource } from "@/lib/store-resource";

export function useStoreData<T>(path: string) {
  const navigate = useNavigate();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!path) return;
    await refreshResource(path);
  }, [path]);
  useEffect(() => { if (!path) { setData(null); setError(""); setLoading(false); return; } return subscribeResource(path, (s) => {
    setData(s.data as T | null); setError(s.error?.message ?? ""); setLoading(s.loading);
    if (s.error instanceof SessionExpired) void navigate({ to: "/login", replace: true });
  }); }, [path, navigate]);
  return { data, error, loading, reload: load };
}
