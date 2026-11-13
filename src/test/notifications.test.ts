import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ storage: {} as Record<string, string> }));
vi.mock("@/lib/storage", () => ({ getItem: async (key: string) => state.storage[key] ?? null, setItem: async (key: string, value: string) => { state.storage[key] = value; } }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
import { setOrderNotifications, initPush } from "@/lib/native";
describe("merchant notification consent", () => {
  beforeEach(() => { state.storage = {}; });
  it("does not register automatically without explicit merchant consent", async () => expect(await initPush(() => {})).toBe(false));
  it("does not claim notifications are enabled without Firebase native configuration", async () => {
    await expect(setOrderNotifications(true, () => {})).rejects.toThrow("Firebase");
    expect(state.storage["notificationsEnabled"]).not.toBe("1");
  });
  it("remembers opting out", async () => { await setOrderNotifications(false, () => {}); expect(state.storage["notificationsEnabled"]).toBe("0"); });
});