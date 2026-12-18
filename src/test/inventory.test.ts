import { describe, expect, it } from "vitest";
import { daysLeft, findByCode, salesByProduct, searchStock, stockState, validateStockUpdate, type StockProduct } from "@/lib/inventory";

const p = (x: Partial<StockProduct>): StockProduct => ({ _id: x._id ?? "1", name: x.name ?? "عصير", price: 1500, ...x });

describe("inventory", () => {
  it("classifies stock", () => {
    expect(stockState(p({}))).toBe("untracked");
    expect(stockState(p({ stockQty: 0 }))).toBe("out");
    expect(stockState(p({ stockQty: 3 }))).toBe("low");
    expect(stockState(p({ stockQty: 3, lowStockAt: 2 }))).toBe("ok");
  });
  it("finds a product by exact barcode or SKU and never guesses", () => {
    const list = [p({ _id: "a", barcode: "6221234567890" }), p({ _id: "b", sku: "JUICE-1" })];
    expect(findByCode(list, " 6221234567890 ")?._id).toBe("a");
    expect(findByCode(list, "JUICE-1")?._id).toBe("b");
    expect(findByCode(list, "622123456789")).toBeNull();
    expect(searchStock(list, "6221234567890").map((x) => x._id)).toEqual(["a"]);
  });
  it("counts units sold from delivered orders only, within the period", () => {
    const now = Date.parse("2026-12-18T12:00:00Z");
    const orders = [
      { status: "delivered", createdAt: "2026-12-18T09:00:00Z", items: [{ name: "عصير", quantity: 2, price: 1500 }] },
      { status: "delivered", createdAt: "2026-12-10T09:00:00Z", items: [{ name: "عصير", quantity: 5, price: 1500 }] },
      { status: "rejected", createdAt: "2026-12-18T10:00:00Z", items: [{ name: "عصير", quantity: 9, price: 1500 }] },
    ];
    expect(salesByProduct(orders, 1, now)).toEqual([{ name: "عصير", qty: 2, revenue: 3000 }]);
    expect(salesByProduct(orders, 30, now)[0]?.qty).toBe(7);
  });
  it("estimates days left and validates input", () => {
    expect(daysLeft(30, 60, 30)).toBe(15);
    expect(daysLeft(30, 0, 30)).toBeNull();
    expect(() => validateStockUpdate({ stockQty: -1 })).toThrow();
    expect(() => validateStockUpdate({ barcode: "abc def!" })).toThrow();
    expect(validateStockUpdate({ barcode: " 622 1 " }).barcode).toBe("6221");
  });
});
