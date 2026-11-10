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

import { messageFor, CODE_MESSAGES } from "@/lib/auth";
describe("login error messages", () => {
  it("wrong password → clear Arabic message", () => {
    expect(messageFor(401, { code: "INVALID_CREDENTIALS" })).toBe(CODE_MESSAGES["INVALID_CREDENTIALS"]);
  });
  it("server down → server message", () => {
    expect(messageFor(503, {})).toContain("السيرفر");
  });
  it("password not set → points to forgot password", () => {
    expect(messageFor(409, { code: "PASSWORD_NOT_SET" })).toContain("نسيت كلمة المرور");
  });
});
