import { describe, expect, it } from "vitest";
import { validateWithdrawal } from "@/lib/merchant-extras";
describe("withdrawal request", () => {
  it("accepts an amount within the balance", () => expect(validateWithdrawal(485, 485, "instapay", "01000000000").amount).toBe(485));
  it("refuses more than the balance", () => expect(() => validateWithdrawal(486, 485, "bank", "EG12345")).toThrow());
  it("refuses zero", () => expect(() => validateWithdrawal(0, 485, "bank", "EG12345")).toThrow());
  it("refuses unknown methods", () => expect(() => validateWithdrawal(10, 485, "cash", "EG12345")).toThrow());
  it("accepts amounts with two decimals that are inexact in floating point", () => {
    for (const v of [19.99, 0.29, 1.15, 4.35, 1005.07]) expect(validateWithdrawal(v, 2000, "instapay", "01000000000").amount).toBe(v);
  });
  it("refuses more than two decimals", () => expect(() => validateWithdrawal(10.001, 485, "bank", "EG12345")).toThrow());
});
