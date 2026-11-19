import { describe, it, expect } from "vitest";
import { pauseUntil, minutesLeft, validPrep, shouldRing, parseAddOns, waLink } from "@/lib/merchant-extras";

describe("merchant extras", () => {
  it("pauses the store for 15/30/60 minutes only", () => {
    expect(pauseUntil(30, 0)).toBe(new Date(30 * 60000).toISOString());
    expect(() => pauseUntil(45, 0)).toThrow();
    expect(minutesLeft(new Date(15 * 60000).toISOString(), 0)).toBe(15);
  });
  it("prep time must be 5-120 minutes", () => {
    expect(validPrep(20)).toBe(20);
    expect(() => validPrep(3)).toThrow();
    expect(() => validPrep(121)).toThrow();
  });
  it("alarm rings only while a pending order exists and enabled", () => {
    expect(shouldRing([{ status: "pending" }], true)).toBe(true);
    expect(shouldRing([{ status: "accepted" }], true)).toBe(false);
    expect(shouldRing([{ status: "pending" }], false)).toBe(false);
  });
  it("parses add-ons in pounds to piasters", () => {
    expect(parseAddOns("جبنة زيادة - 10\nبدون بصل")).toEqual([{ name: "جبنة زيادة", price: 1000 }, { name: "بدون بصل", price: 0 }]);
  });
  it("whatsapp uses Egypt code", () => { expect(waLink("01122334455")).toBe("https://wa.me/201122334455"); });
});
