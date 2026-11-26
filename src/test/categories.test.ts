import { describe, expect, it } from "vitest";
import { addCategory, groupByCategory, mergeCategories } from "@/lib/categories";
describe("store categories", () => {
  it("puts Syrian sandwich and kaiser inside the sandwiches category", () => {
    const products = [{ name: "سندوتش سوري", category: "سندوتشات" }, { name: "كايزر", category: "سندوتشات" }, { name: "بيبسي", category: "مشروبات" }];
    const groups = groupByCategory(mergeCategories(["سندوتشات"], products), products);
    expect(groups[0]).toEqual({ name: "سندوتشات", items: [products[0], products[1]] });
    expect(groups[1]?.name).toBe("مشروبات");
  });
  it("shows an empty new category so products can be added to it", () => {
    expect(groupByCategory(addCategory([], "  حلويات "), [])).toEqual([{ name: "حلويات", items: [] }]);
  });
  it("rejects a duplicate category", () => { expect(() => addCategory(["سندوتشات"], "سندوتشات")).toThrow(); });
  it("keeps uncategorized products visible", () => { expect(groupByCategory<{ name: string; category?: string }>([], [{ name: "x" }])).toEqual([{ name: "", items: [{ name: "x" }] }]); });
});
