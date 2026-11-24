import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ storage: {} as Record<string, string>, listeners: {} as Record<string, (value: { value: string }) => Promise<void> | void>, fail: false, registerDevice: vi.fn() }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => "android" } }));
vi.mock("@/config/app", () => ({ APP_CONFIG: { pushEnabled: true } }));
vi.mock("@/lib/storage", () => ({ getItem: async (key: string) => state.storage[key] ?? null, setItem: async (key: string, value: string) => { state.storage[key] = value; }, removeItem: async (key: string) => { delete state.storage[key]; } }));
vi.mock("@/lib/api", () => ({ storeApi: state.registerDevice }));
vi.mock("@capacitor/push-notifications", () => ({ PushNotifications: {
  requestPermissions: async () => ({ receive: "granted" }), createChannel: vi.fn(), unregister: vi.fn(),
  removeAllListeners: async () => { state.listeners = {}; },
  addListener: async (name: string, callback: (value: { value: string }) => Promise<void> | void) => { state.listeners[name] = callback; },
  register: async () => { if (state.fail) state.listeners["registrationError"]?.({ value: "" }); else await state.listeners["registration"]?.({ value: "test-device-token" }); },
} }));
import { initPush, setOrderNotifications } from "@/lib/native";
describe("honest device registration", () => {
  beforeEach(() => { state.storage = { session: JSON.stringify({ user: { id: "test-merchant", role: "store" } }), notificationsEnabled: "1" }; state.listeners = {}; state.fail = false; state.registerDevice.mockReset().mockResolvedValue({ ok: true }); });
  it("confirms delivery registration only after the authenticated endpoint accepts the token", async () => {
    await expect(initPush(() => {})).resolves.toBe(true);
    expect(state.registerDevice).toHaveBeenCalledWith("/store/device-tokens", expect.objectContaining({ method: "POST" })); expect(state.storage["pushToken"]).toBe("test-device-token");
  });
  it("does not store a token or report successful activation when the server refuses registration", async () => {
    state.registerDevice.mockRejectedValue(new Error("permission denied"));
    await expect(setOrderNotifications(true, () => {})).rejects.toThrow();
    expect(state.storage["pushToken"]).toBeUndefined(); expect(state.storage["notificationsEnabled"]).toBe("0");
  });
  it("surfaces native registration errors instead of reporting success", async () => {
    state.fail = true; await expect(initPush(() => {})).rejects.toThrow(); expect(state.registerDevice).not.toHaveBeenCalled();
  });
});