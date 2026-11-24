import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ values: {} as Record<string, string> }));
vi.mock("@/lib/storage", () => ({ getItem: async (key: string) => state.values[key] ?? null, setItem: async (key: string, value: string) => { state.values[key] = value; }, removeItem: async (key: string) => { delete state.values[key]; } }));
import { requestDeletion, cancelDeletion, getOrder, orderAction, logoutMerchant } from "@/lib/api";
import { imageType, prepareImage, MAX_IMAGE_BYTES } from "@/lib/image-validation";
import { responseError } from "@/lib/api-error";
const reply = (data: unknown, status = 200) => new Response(JSON.stringify({ data }), { status });
describe("security report request boundaries", () => {
  beforeEach(() => { state.values = { session: JSON.stringify({ user: { role: "store" }, tokens: { accessToken: "access-test", refreshToken: "refresh-test" } }) }; vi.stubGlobal("fetch", vi.fn(async () => reply({ status: "pending" }))); });
  it("sends deletion to the protected merchant endpoint with bearer and reauthentication, never a phone identity", async () => {
    await requestDeletion("closing store", "password-for-test");
    const [url, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    expect(url).toBe("https://www.aho-eg.com/api/store/account-deletion");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer access-test");
    expect(JSON.parse(String(init?.body))).toEqual({ reason: "closing store", password: "password-for-test" });
  });
  it("refuses deletion without reauthentication", () => { expect(() => requestDeletion("", "")).toThrow(); expect(fetch).not.toHaveBeenCalled(); });
  it("requires a session to cancel deletion", async () => { state.values = {}; await expect(cancelDeletion({ requestId: "request", receipt: "receipt" })).rejects.toThrow(); expect(fetch).not.toHaveBeenCalled(); });
  it("fetches one order instead of the merchant archive", async () => { vi.stubGlobal("fetch", vi.fn(async () => reply({ _id: "one" }))); expect(await getOrder("one")).toEqual({ _id: "one" }); expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("https://www.aho-eg.com/api/store/orders/one"); });
  it("does not submit a rejection without its reason", () => { expect(() => orderAction("one", "reject")).toThrow(); expect(fetch).not.toHaveBeenCalled(); });
  it("clears local private data even when server revocation fails", async () => { state.values["inbox"] = "private"; state.values["deletionTicket"] = "receipt"; vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); })); expect(await logoutMerchant()).toBe(false); expect(state.values["session"]).toBeUndefined(); expect(state.values["inbox"]).toBeUndefined(); expect(state.values["deletionTicket"]).toBeUndefined(); });
});
describe("image validation", () => {
  it("rejects executable bytes despite a renamed JPEG extension", () => expect(imageType(new Uint8Array([77, 90, 144, 0]))).toBeNull());
  it("recognizes JPEG, PNG and WebP by bytes", () => { expect(imageType(new Uint8Array([255, 216, 255, 0]))).toBe("image/jpeg"); expect(imageType(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe("image/png"); expect(imageType(new TextEncoder().encode("RIFF1234WEBP"))).toBe("image/webp"); });
  it("rejects empty files", async () => { await expect(prepareImage(new File([], "photo.jpg", { type: "image/jpeg" }))).rejects.toThrow(); });
  it("enforces the 8 MB limit before decoding", async () => { await expect(prepareImage(new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "photo.jpg"))).rejects.toThrow(); });
});
describe("error classification", () => {
  it("distinguishes forbidden access from offline and server failure", () => { expect(responseError(403).kind).toBe("permission"); expect(responseError(503).kind).toBe("server"); expect(responseError(401).kind).toBe("session"); expect(responseError(404).kind).toBe("unavailable"); });
});
