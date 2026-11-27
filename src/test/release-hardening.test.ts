import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("@tanstack/react-start/server-entry", () => ({ default: { fetch: async () => new Response("ok", { headers: { "content-type": "text/html" } }) } }));
import server from "@/server";
import { existsSync } from "node:fs";

describe("release hardening", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("ships no demo data module", () => { expect(existsSync("src/lib/demo.ts")).toBe(false); });
  it("blocks framing and microphone, allows camera/location only for itself", async () => {
    const r = await server.fetch(new Request("https://x/"), {}, {});
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(r.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
    expect(r.headers.get("permissions-policy")).toBe("camera=(self), geolocation=(self), microphone=()");
  });
});
