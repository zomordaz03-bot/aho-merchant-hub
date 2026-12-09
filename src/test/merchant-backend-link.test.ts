import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/storage", () => ({ getItem: async () => JSON.stringify({ tokens: { accessToken: "merchant-token", refreshToken: "refresh" } }), removeItem: vi.fn(), setItem: vi.fn() }));
import { createStoreCategory, productCategory } from "@/lib/merchant-catalog";
import { parseStoreCategories } from "@/lib/category-records";
import { uploadMerchantContract } from "@/lib/merchant-contract-files";
import { storeApi } from "@/lib/api";

const category = { id: "sandwiches-id", name: "سندوتشات", sortOrder: 1, isActive: true };
describe("official merchant backend integration", () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());
  it("creates categories at the dedicated endpoint rather than profile", async () => {
    const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) => Response.json({ data: category })); vi.stubGlobal("fetch", fetch);
    expect(await createStoreCategory([], " سندوتشات ")).toEqual(category);
    expect(fetch.mock.calls[0]?.[0]).toContain("/store/categories");
  });
  it("links sandwich products to the server category ID", () => {
    expect(productCategory([category], "sandwiches-id")).toEqual({ categoryId: "sandwiches-id", category: "سندوتشات" });
  });
  it("rejects inactive or unknown category IDs", () => {
    expect(() => productCategory([{ ...category, isActive: false }], category.id)).toThrow();
    expect(() => productCategory([category], "foreign-store-id")).toThrow();
  });
  it("does not invent categories for malformed successful reads", () => expect(() => parseStoreCategories({ items: [] })).toThrow());
  it("uploads only multipart file and metadata using bearer without cookies or signature claims", async () => {
    const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) => Response.json({ data: { id: "upload-1", title: "عقد تعاون", version: "1.0", status: "under_review" } }));
    vi.stubGlobal("fetch", fetch);
    const file = new File(["%PDF-1.7 test"], "contract.pdf", { type: "application/pdf" });
    vi.spyOn(file, "slice").mockReturnValue(Object.assign(new Blob(), { arrayBuffer: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer }));
    expect((await uploadMerchantContract(file)).status).toBe("under_review");
    const request = fetch.mock.calls[0];
    expect(request?.[0]).toContain("/store/contracts/upload");
    expect(request?.[1]?.credentials).toBe("omit");
    const headers = new Headers(request?.[1]?.headers);
    expect(headers.get("authorization")).toBe("Bearer merchant-token");
    expect(headers.has("content-type")).toBe(false);
    const body = request?.[1]?.body;
    expect(body).toBeInstanceOf(FormData);
    if (!(body instanceof FormData)) throw new Error("Expected multipart");
    expect(body.get("file")).toBeInstanceOf(File);
    expect(body.has("token")).toBe(false); expect(body.has("signedAt")).toBe(false);
  });
  it("rejects invalid paginated contract reads", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { items: [{ status: "approved" }] } })));
    await expect(storeApi("/store/contracts?page=2")).rejects.toThrow();
  });
});