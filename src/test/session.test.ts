import { describe, it, expect, vi, beforeEach } from "vitest";
const store: Record<string, string> = {};
vi.mock("@/lib/storage", () => ({
  getItem: async (k: string) => store[k] ?? null,
  setItem: async (k: string, v: string) => { store[k] = v; },
  removeItem: async (k: string) => { delete store[k]; },
}));
import { storeApi, SessionExpired } from "@/lib/api";
const jwt = (expSec: number) => `x.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSec }))}.y`;
const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("long-lived merchant session", () => {
  beforeEach(() => { for (const k in store) delete store[k]; });
  it("renews an expired access token silently instead of asking to sign in", async () => {
    store["session"] = JSON.stringify({ tokens: { accessToken: jwt(-10), refreshToken: "r1" } });
    const fresh = jwt(3600);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.endsWith("/auth/refresh")
      ? ok({ ok: true, data: { accessToken: fresh, refreshToken: "r2" } }) : ok({ ok: true, data: [1] })));
    expect(await storeApi("/store/orders")).toEqual([1]);
    expect(JSON.parse(store["session"]).tokens).toEqual({ accessToken: fresh, refreshToken: "r2" });
  });
  it("keeps the session when offline", async () => {
    store["session"] = JSON.stringify({ tokens: { accessToken: jwt(-10), refreshToken: "r1" } });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("net"); }));
    await expect(storeApi("/store/orders")).rejects.not.toBeInstanceOf(SessionExpired);
    expect(store["session"]).toBeDefined();
  });
  it("signs out only when the server rejects the refresh token", async () => {
    store["session"] = JSON.stringify({ tokens: { accessToken: jwt(-10), refreshToken: "bad" } });
    vi.stubGlobal("fetch", vi.fn(async () => ok({ ok: false }, 401)));
    await expect(storeApi("/store/orders")).rejects.toBeInstanceOf(SessionExpired);
    expect(store["session"]).toBeUndefined();
  });
  it.each([200, 401])("never erases a new session when an old refresh finishes with %s", async (status) => {
    store["session"] = JSON.stringify({ tokens: { accessToken: jwt(-10), refreshToken: "old-owner" } });
    const newer = JSON.stringify({ tokens: { accessToken: jwt(3600), refreshToken: "new-owner" } });
    vi.stubGlobal("fetch", vi.fn(async () => { store["session"] = newer; return ok({ data: { accessToken: jwt(3600), refreshToken: "old-rotated" } }, status); }));
    await expect(storeApi("/store/orders")).rejects.toBeInstanceOf(SessionExpired); expect(store["session"]).toBe(newer);
  });
  it("never erases a new session after an old request receives 401", async () => {
    store["session"] = JSON.stringify({ tokens: { accessToken: jwt(3600), refreshToken: "old-owner" } });
    const newer = JSON.stringify({ tokens: { accessToken: jwt(3600), refreshToken: "new-owner" } });
    vi.stubGlobal("fetch", vi.fn(async () => { store["session"] = newer; return ok({ ok: false }, 401); }));
    await expect(storeApi("/store/orders")).rejects.toBeInstanceOf(SessionExpired); expect(store["session"]).toBe(newer);
  });
});
