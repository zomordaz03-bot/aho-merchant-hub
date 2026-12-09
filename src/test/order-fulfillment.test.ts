import { beforeEach, describe, expect, it, vi } from "vitest";
import { canConfirmPickup, confirmPickup, openLiveCamera, pickupPin } from "@/lib/order-fulfillment";
import { storeApi, type OrderDetail } from "@/lib/api";
vi.mock("@/lib/api", () => ({ storeApi: vi.fn() }));
vi.mock("@/lib/native", () => ({ isNative: () => false }));
const api = vi.mocked(storeApi);
const order: OrderDetail = { _id: "order/1", orderNumber: "1", status: "ready", fulfillment: "pickup", pickupConfirmation: { enabled: true }, total: 1000, createdAt: "2026-12-05T08:00:00Z", items: [] };
beforeEach(() => api.mockReset());
describe("customer pickup", () => {
  it("requires exactly four digits and preserves leading zeroes", () => {
    expect(pickupPin("٠١٢٣")).toBe("0123");
    for (const value of ["123", "12345", "12a4", "1 23"]) expect(() => pickupPin(value)).toThrow();
  });
  it("never enables pickup for delivery, unready or unsupported orders", () => {
    expect(canConfirmPickup(order)).toBe(true);
    expect(canConfirmPickup({ ...order, fulfillment: "delivery" })).toBe(false);
    expect(canConfirmPickup({ ...order, status: "accepted" })).toBe(false);
    expect(canConfirmPickup({ ...order, pickupConfirmation: { enabled: false } })).toBe(false);
    expect(canConfirmPickup({ fulfillment: "pickup", status: "ready" })).toBe(false);
  });
  it("sends the PIN to the server, encodes the ID and confirms delivered read-back", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce({ ...order, status: "delivered" });
    expect((await confirmPickup(order, "0123", "attempt-1")).status).toBe("delivered");
    expect(api).toHaveBeenNthCalledWith(1, "/store/orders/order%2F1/confirm-pickup", { method: "POST", headers: { "Idempotency-Key": "attempt-1" }, body: '{"pickupCode":"0123"}' });
    expect(api).toHaveBeenNthCalledWith(2, "/store/orders/order%2F1");
  });
  it("does not turn a successful HTTP response into an unverified delivery", async () => {
    api.mockResolvedValueOnce({}).mockResolvedValueOnce(order);
    await expect(confirmPickup(order, "0123", "attempt-1")).rejects.toThrow();
  });
  it("refuses unsupported confirmation before making any request", async () => {
    await expect(confirmPickup({ ...order, pickupConfirmation: { enabled: false } }, "0123", "attempt-1")).rejects.toThrow();
    expect(api).not.toHaveBeenCalled();
  });
  it("propagates a wrong or locked code from the server without reading a success", async () => {
    api.mockRejectedValueOnce(new Error("PICKUP_CODE_INVALID"));
    await expect(confirmPickup(order, "0123", "attempt-1")).rejects.toThrow("PICKUP_CODE_INVALID");
    expect(api).toHaveBeenCalledTimes(1);
  });
});
describe("live handover capture", () => {
  it("requests a live rear camera without microphone", async () => {
    const getUserMedia = vi.fn().mockResolvedValue({});
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
    await openLiveCamera();
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { ideal: "environment" } }, audio: false });
  });
  it("camera denial does not fall back to another image source", async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
    await expect(openLiveCamera()).rejects.toThrow("denied");
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });
});