import { beforeEach, describe, expect, it, vi } from "vitest";
import { changeProductAvailability, changeStoreAvailability, filterAvailability, storeAccepting } from "@/lib/availability";
import { storeApi } from "@/lib/api";
vi.mock("@/lib/api", () => ({ storeApi: vi.fn() }));
const api = vi.mocked(storeApi);
beforeEach(() => api.mockReset());
describe("merchant availability", () => {
  it("closed stores do not accept orders even without a pause", () => {
    expect(storeAccepting({ isOpen: false })).toBe(false);
  });
  it("active pauses override an open store", () => {
    expect(storeAccepting({ isOpen: true, pausedUntil: "2026-12-02T08:00:00Z" }, Date.parse("2026-12-02T07:00:00Z"))).toBe(false);
    expect(storeAccepting({ isOpen: true, pausedUntil: null })).toBe(true);
  });
  it("unknown store state never becomes open", () => expect(storeAccepting(null)).toBe(false));
  it("opening clears a peak-hour pause and confirms the saved state", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce({ isOpen: true, pausedUntil: null });
    await changeStoreAvailability(true);
    expect(api).toHaveBeenNthCalledWith(1, "/store/profile", { method: "PATCH", body: '{"isOpen":true,"pausedUntil":null}' });
    expect(api).toHaveBeenNthCalledWith(2, "/store/profile");
  });
  it("rejects a store update that did not persist", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce({ isOpen: true });
    await expect(changeStoreAvailability(false)).rejects.toThrow();
  });
  it("stops an item without deleting it or scheduling automatic reopening", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce([{ _id: "p/1", name: "سوري", price: 5000, isAvailable: false }]);
    await changeProductAvailability("p/1", false);
    expect(api).toHaveBeenNthCalledWith(1, "/store/products/p%2F1", { method: "PATCH", body: '{"isAvailable":false,"availableAt":null}' });
  });
  it("rejects an item update that did not persist", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce([{ _id: "p", isAvailable: true }]);
    await expect(changeProductAvailability("p", false)).rejects.toThrow();
  });
  it("filters unavailable items by their names without changing records", () => {
    const products = [{ _id: "a", name: "سوري", price: 5000, isAvailable: false }, { _id: "b", name: "كايزر", price: 3000, isAvailable: true }];
    expect(filterAvailability(products, " سوري ", "unavailable").map((p) => p._id)).toEqual(["a"]);
    expect(filterAvailability(products, "", "available").map((p) => p._id)).toEqual(["b"]);
    expect(products).toHaveLength(2);
  });
});