import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock("@/lib/api", () => ({ storeApi: api.call }));
import { clearResources, refreshResource, setResourcesPaused, subscribeResource } from "@/lib/store-resource";
import { ApiError } from "@/lib/api-error";
describe("shared merchant updates", () => {
  beforeEach(() => { vi.useFakeTimers(); clearResources(); setResourcesPaused(false); api.call.mockReset().mockResolvedValue([{ _id: "one" }]); Object.defineProperty(document, "hidden", { configurable: true, value: false }); Object.defineProperty(navigator, "onLine", { configurable: true, value: true }); });
  afterEach(() => { clearResources(); vi.useRealTimers(); });
  it("deduplicates simultaneous screen and alert reads", async () => { const a = subscribeResource("/store/orders", () => {}); const b = subscribeResource("/store/orders", () => {}); await refreshResource("/store/orders"); expect(api.call).toHaveBeenCalledTimes(1); a(); b(); });
  it("never polls while locked or backgrounded", async () => { setResourcesPaused(true); const stop = subscribeResource("/store/orders", () => {}); await refreshResource("/store/orders"); expect(api.call).not.toHaveBeenCalled(); stop(); });
  it("retains last successful data during network failure", async () => { let data: unknown; let error: unknown; const stop = subscribeResource("/store/orders", (s) => { data = s.data; error = s.error; }); await refreshResource("/store/orders"); api.call.mockRejectedValue(new ApiError("offline", 0, "offline")); await refreshResource("/store/orders"); expect(data).toEqual([{ _id: "one" }]); expect(error).toBeInstanceOf(ApiError); stop(); });
  it("clears cached personal data on logout", async () => { let data: unknown; const stop = subscribeResource("/store/orders", (s) => { data = s.data; }); await refreshResource("/store/orders"); clearResources(); expect(data).toBeNull(); stop(); });
  it("backs off after failures instead of continuing the 15-second cadence", async () => { api.call.mockRejectedValue(new ApiError("server", 503, "unavailable")); const stop = subscribeResource("/store/orders", () => {}); await refreshResource("/store/orders"); await vi.advanceTimersByTimeAsync(15000); expect(api.call).toHaveBeenCalledTimes(1); await vi.advanceTimersByTimeAsync(15000); expect(api.call).toHaveBeenCalledTimes(2); stop(); });
  it("removes cached private data after permission revocation", async () => {
    let data: unknown; const stop = subscribeResource("/store/orders", (snapshot) => { data = snapshot.data; });
    await refreshResource("/store/orders"); expect(data).toEqual([{ _id: "one" }]);
    api.call.mockRejectedValueOnce(new ApiError("permission", 403, "denied")); await refreshResource("/store/orders"); expect(data).toBeNull(); stop();
  });
});
