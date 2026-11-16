import { describe, it, expect } from "vitest";
import { productPayload } from "@/lib/api";
const base = { name: "برجر", price: "85", category: "", description: "", isAvailable: true };
describe("productPayload", () => {
  it("converts pounds to piasters", () => expect(productPayload({ ...base, price: "85.5" }).price).toBe(8550));
  it("rejects zero price", () => expect(() => productPayload({ ...base, price: "0" })).toThrow());
  it("rejects short name", () => expect(() => productPayload({ ...base, name: " a " })).toThrow());
});
