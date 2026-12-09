import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ session: JSON.stringify({ tokens: { accessToken: "opaque", refreshToken: "refresh" } }) }));
vi.mock("@/lib/storage", () => ({ getItem: async () => state.session, setItem: vi.fn(), removeItem: vi.fn() }));
vi.mock("@/lib/image-validation", () => ({ prepareImage: async () => ({ data: "data:image/jpeg;base64,AA", contentType: "image/jpeg", fileName: "h.jpg" }) }));
import { uploadImage } from "@/lib/api";
const file = new File(["x"], "h.jpg", { type: "image/jpeg" });
describe("handover photo upload", () => {
  beforeEach(() => vi.unstubAllGlobals());
  it("links the handover photo to its order", async () => {
    const fetchMock = vi.fn(async () => Response.json({ url: "https://www.aho-eg.com/u/h.jpg" }));
    vi.stubGlobal("fetch", fetchMock);
    await uploadImage(file, "handover", "order-1");
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body).toMatchObject({ kind: "handover", orderId: "order-1" });
  });
  it("refuses a handover upload without an order", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(uploadImage(file, "handover")).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("does not attach an order to product photos", async () => {
    const fetchMock = vi.fn(async () => Response.json({ url: "https://www.aho-eg.com/u/p.jpg" }));
    vi.stubGlobal("fetch", fetchMock);
    await uploadImage(file, "product");
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.orderId).toBeUndefined();
  });
});
