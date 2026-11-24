import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ native: true, legacy: {} as Record<string, string>, vault: {} as Record<string, string>, fail: false }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => state.native } }));
vi.mock("@capacitor/preferences", () => ({ Preferences: { then: () => { throw new Error("Capacitor proxy must not be awaited"); }, get: async ({ key }: { key: string }) => ({ value: state.legacy[key] ?? null }), set: async ({ key, value }: { key: string; value: string }) => { state.legacy[key] = value; }, remove: async ({ key }: { key: string }) => { delete state.legacy[key]; } } }));
vi.mock("@aparajita/capacitor-secure-storage", () => ({ KeychainAccess: { whenUnlockedThisDeviceOnly: 1 }, SecureStorage: { then: () => { throw new Error("Capacitor proxy must not be awaited"); }, setKeyPrefix: vi.fn(), setSynchronize: vi.fn(), setDefaultKeychainAccess: vi.fn(), get: async (key: string) => state.vault[key] ?? null, set: async (key: string, value: string) => { if (state.fail) throw new Error("vault unavailable"); state.vault[key] = value; }, remove: async (key: string) => { delete state.vault[key]; } } }));
import { getItem, setItem, removeItem } from "@/lib/storage";
describe("merchant secure storage", () => {
  beforeEach(() => { state.native = true; state.fail = false; state.legacy = {}; state.vault = {}; sessionStorage.clear(); });
  it("migrates a native session before deleting its legacy plaintext copy", async () => { state.legacy["session"] = "bearer"; expect(await getItem("session")).toBe("bearer"); expect(state.vault["session"]).toBe("bearer"); expect(state.legacy["session"]).toBeUndefined(); });
  it("fails closed when encrypted persistence fails without deleting the migration source", async () => { state.legacy["session"] = "bearer"; state.fail = true; await expect(getItem("session")).rejects.toThrow(); expect(state.legacy["session"]).toBe("bearer"); });
  it("never falls back to native plaintext writes", async () => { state.fail = true; await expect(setItem("session", "bearer")).rejects.toThrow(); expect(state.legacy["session"]).toBeUndefined(); });
  it("uses tab-scoped browser sessions instead of durable Preferences tokens", async () => { state.native = false; state.legacy["session"] = "old"; await setItem("session", "new"); expect(sessionStorage.getItem("aho.session")).toBe("new"); expect(state.legacy["session"]).toBeUndefined(); expect(await getItem("session")).toBe("new"); });
  it("purges both legacy and encrypted credentials", async () => { state.vault["session"] = "secret"; state.legacy["session"] = "old"; await removeItem("session"); expect(state.vault["session"]).toBeUndefined(); expect(state.legacy["session"]).toBeUndefined(); });
  it("purges account-owned data without changing existing settings", async () => {
    for (const key of ["session", "inbox", "deletionTicket", "pushToken"]) { state.vault[key] = "private"; state.legacy[key] = "old"; }
    state.legacy["notificationsEnabled"] = "1"; state.legacy["theme"] = "dark";
    await removeItem("session");
    for (const key of ["session", "inbox", "deletionTicket", "pushToken"]) { expect(state.vault[key]).toBeUndefined(); expect(state.legacy[key]).toBeUndefined(); }
    expect(state.legacy["notificationsEnabled"]).toBe("1"); expect(state.legacy["theme"]).toBe("dark");
  });
});
