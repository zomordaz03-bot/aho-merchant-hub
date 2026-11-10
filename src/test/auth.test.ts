import { describe, expect, it } from "vitest";
import { idField, isPhone, normalizeId } from "@/lib/auth";

describe("merchant auth identifiers", () => {
  it("sends phones as phone and emails as lowercase email", () => {
    expect(idField("01000000002")).toEqual({ phone: "01000000002" });
    expect(idField("Shop@Aho.com")).toEqual({ email: "shop@aho.com" });
  });
  it("accepts Arabic digits for Egyptian mobiles", () => {
    expect(isPhone(normalizeId("٠١٠٠٠٠٠٠٠٠٢"))).toBe(true);
    expect(isPhone("0123")).toBe(false);
  });
});
