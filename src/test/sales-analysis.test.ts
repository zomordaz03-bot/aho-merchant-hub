import { describe, it, expect } from "vitest";
import { eligibleOrders, summarizeOrders, analysisSchema } from "@/lib/sales-analysis";
import type { Order } from "@/lib/api";
const orders: Order[] = [
  { _id: "1", orderNumber: "1", status: "delivered", total: 20000, createdAt: "2026-11-12T22:30:00Z", items: [{ name: "وجبة", quantity: 2, price: 10000 }], customerId: { phone: "private" } },
  { _id: "2", orderNumber: "2", status: "cancelled", total: 15000, createdAt: "2026-11-13T10:00:00Z", items: [] },
];
const selection = { from: "2026-11-13", to: "2026-11-13", status: "all" as const, orderIds: ["1", "2"], fields: ["sales", "products", "timing", "statuses"] as const };
describe("merchant sales selection", () => {
  it("includes the full selected date in Cairo time", () => expect(eligibleOrders(orders, selection)).toHaveLength(2));
  it("counts sales from delivered orders only and converts piasters to EGP", () => expect(summarizeOrders(orders, { ...selection, fields: [...selection.fields] }).revenueEgp).toBe(200));
  it("uses only the merchant's selected orders", () => expect(summarizeOrders(orders, { ...selection, orderIds: ["2"], fields: [...selection.fields] }).selectedOrderCount).toBe(1));
  it("omits deselected data and customer personal information", () => {
    const result = summarizeOrders(orders, { ...selection, fields: ["statuses"] });
    expect(result).not.toHaveProperty("revenueEgp");
    expect(JSON.stringify(result)).not.toContain("private");
  });
  it("rejects reversed date ranges", () => expect(analysisSchema.safeParse({ ...selection, from: "2026-11-14" }).success).toBe(false));
});