import { describe, it, expect } from "vitest";
import { diffNewPending } from "@/lib/order-watch";
const o = (id: string, status = "pending") => ({ _id: id, orderNumber: id, status, total: 0, createdAt: "" }) as never;
describe("diffNewPending", () => {
  it("does not alert on first load", () => { expect(diffNewPending([o("a")], null).fresh).toEqual([]); });
  it("alerts only on unseen pending orders", () => {
    const { next } = diffNewPending([o("a")], null);
    expect(diffNewPending([o("a"), o("b"), o("c", "delivered")], next).fresh).toEqual(["b"]);
  });
});
