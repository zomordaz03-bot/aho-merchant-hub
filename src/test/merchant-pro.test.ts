import { describe, expect, it } from "vitest";
import { comboSaving, dailyReport, defaultSchedule, isOpenAt, isOutdated, move, ordersCsv, tomorrowStart, validateChanges, validateCoupon } from "@/lib/merchant-pro";

describe("opening hours", () => {
  it("opens and closes on schedule, incl. past midnight and holidays", () => {
    const s = defaultSchedule();
    s.days[1] = { day: 1, open: "18:00", close: "02:00", closed: false };
    expect(isOpenAt(s, new Date(2026, 10, 16, 19, 0))).toBe(true); // Monday 7pm
    expect(isOpenAt(s, new Date(2026, 10, 17, 1, 30))).toBe(true); // Tue 1:30am from Monday
    expect(isOpenAt(s, new Date(2026, 10, 16, 9, 0))).toBe(false);
    s.holidays = ["2026-11-18"];
    expect(isOpenAt(s, new Date(2026, 10, 18, 12, 0))).toBe(false);
  });
});
it("out-for-today product returns at next midnight", () => {
  const t = new Date(tomorrowStart(new Date(2026, 10, 19, 15, 0)));
  expect([t.getDate(), t.getHours()]).toEqual([20, 0]);
});
it("coupon percent must be 5–90 and end after start", () => {
  const base = { code: "aho20", kind: "percent" as const, value: 20, startsAt: "2026-11-01", endsAt: "2026-11-10" };
  expect(validateCoupon(base).code).toBe("AHO20");
  expect(() => validateCoupon({ ...base, value: 95 })).toThrow();
  expect(() => validateCoupon({ ...base, endsAt: "2026-10-01" })).toThrow();
});
it("combo price must be below items total", () => {
  const ps = [{ _id: "a", price: 5000 }, { _id: "b", price: 3000 }];
  expect(comboSaving(["a", "b"], 7000, ps)).toBe(1000);
  expect(() => comboSaving(["a", "b"], 9000, ps)).toThrow();
  expect(() => comboSaving(["a"], 100, ps)).toThrow();
});
it("daily report counts sales, rejections and top items", () => {
  const d = new Date(2026, 10, 19, 12).toISOString();
  const r = dailyReport([
    { _id: "1", orderNumber: "1", status: "delivered", total: 1000, createdAt: d, items: [{ name: "بيتزا", quantity: 2, price: 500 }] },
    { _id: "2", orderNumber: "2", status: "rejected", total: 500, createdAt: d, items: [], rejectReason: "صنف خلص" },
  ], new Date(2026, 10, 19));
  expect([r.sales, r.orders, r.rejectRate, r.top[0]?.name, r.reasons[0]?.reason]).toEqual([1000, 2, 50, "بيتزا", "صنف خلص"]);
  expect(ordersCsv([]).startsWith("\uFEFF")).toBe(true);
});
it("order edit can't remove every item", () => {
  expect(() => validateChanges([{ name: "x" }], [{ index: 0, action: "remove" }])).toThrow();
});
it("forced update compares versions", () => {
  expect(isOutdated("1.0.0", "1.2.0")).toBe(true);
  expect(isOutdated("1.10.0", "1.2.0")).toBe(false);
  expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
});
