import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ session: JSON.stringify({ tokens: { accessToken: "opaque", refreshToken: "refresh" } }) }));
vi.mock("@/lib/storage", () => ({ getItem: async () => state.session, setItem: vi.fn(), removeItem: vi.fn() }));
import { storeApi } from "@/lib/api";
import { failedEnvelope, parseApiJson, validateStoreRead } from "@/lib/api-response";
import { csvCell, safeUpdateUrl } from "@/lib/merchant-pro";
describe("truthful server results and safe derived output", () => {
  beforeEach(() => vi.unstubAllGlobals());
  it.each([{ ok: false }, { success: false }])("rejects application failure despite HTTP 200", async (body) => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
    await expect(storeApi("/store/products/id", { method: "PATCH" })).rejects.toThrow();
    expect(failedEnvelope(body)).toBe(true);
  });
  it("rejects HTTP 200 HTML instead of reporting a successful action", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>error</html>")));
    await expect(storeApi("/store/products/id", { method: "PATCH" })).rejects.toThrow();
  });
  it("permits an explicit no-content mutation", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    await expect(storeApi("/store/products/id", { method: "DELETE" })).resolves.toBeUndefined();
  });
  it("rejects an invalid collection instead of displaying a fake empty list", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: {} })));
    await expect(storeApi("/store/orders")).rejects.toThrow();
  });
  it("rejects an incomplete wallet instead of inventing a zero balance", () => {
    expect(() => validateStoreRead("/store/wallet", {})).toThrow();
    expect(() => validateStoreRead("/store/wallet", { balance: 10, pending: 2, payouts: [] })).not.toThrow();
  });
  it.each([null, {}])("rejects an ambiguous empty JSON response", async (body) => { await expect(parseApiJson(Response.json(body))).rejects.toThrow(); });
  it("neutralizes executable spreadsheet cells without changing original text", () => {
    const value = '=HYPERLINK("https://invalid.example")';
    expect(csvCell(value)).toBe('"\'=HYPERLINK(""https://invalid.example"")"');
    expect(csvCell("normal order")).toBe('"normal order"'); expect(value).toBe('=HYPERLINK("https://invalid.example")');
  });
  it.each(["javascript:alert(1)", "https://play.google.com.evil.example/update", "http://play.google.com", "https://user:password@play.google.com/update"])("blocks an untrusted update link %s", (url) => expect(safeUpdateUrl(url)).toBeUndefined());
  it("accepts the official HTTPS update link", () => expect(safeUpdateUrl("https://play.google.com/store/apps/details?id=com.ahoeg.merchant")).toBe("https://play.google.com/store/apps/details?id=com.ahoeg.merchant"));
});