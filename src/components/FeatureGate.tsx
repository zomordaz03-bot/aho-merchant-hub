import type { ReactNode } from "react";
import { useStoreData } from "@/hooks/use-store-data";
/** Optional sections appear only after their own authenticated read succeeds. */
export function FeatureGate({ path, children }: { path: string; children: ReactNode }) {
  const { data, error, loading } = useStoreData<unknown>(path);
  return !loading && !error && data !== null ? children : null;
}