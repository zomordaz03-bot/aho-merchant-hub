import { describe, expect, it } from "vitest";
import { ordersCsv, type ReportOrder } from "@/lib/merchant-pro";
import { contractSections, emptyContract } from "@/lib/merchant-contract";

describe("localized output preserves merchant data", () => {
  it("keeps custom rejection content formula-safe in both export languages", () => {
    const order: ReportOrder = { _id: "1", orderNumber: "=1+1", createdAt: "2026-12-07T12:00:00Z", status: "rejected", total: 12500, items: [], rejectReason: "=ملاحظة خاصة بالتاجر" };
    for (const lang of ["ar", "en"] as const) {
      const row = ordersCsv([order], lang).split("\r\n")[1];
      expect(row).toContain('"\'=1+1"');
      expect(row).toContain('"\'=ملاحظة خاصة بالتاجر"');
      expect(row).toContain('"125.00"');
    }
    expect(order.orderNumber).toBe("=1+1");
  });
  it("does not translate or mutate merchant-entered draft values", () => {
    const draft = { ...emptyContract(), company: "شركة الأمانة", merchant: "محمد", commission: "12.5" };
    const before = { ...draft };
    for (const lang of ["ar", "en"] as const) {
      const sections = contractSections(draft, lang);
      expect(sections[0]?.text).toContain("شركة الأمانة");
      expect(sections[0]?.text).toContain("محمد");
      expect(sections[4]?.text).toContain("12.5");
    }
    expect(draft).toEqual(before);
  });
});