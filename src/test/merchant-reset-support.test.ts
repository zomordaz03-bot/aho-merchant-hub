import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dict } from "@/lib/i18n";

const page = readFileSync(join(__dirname, "../routes/forgot-password.tsx"), "utf8");

describe("merchant forgot password", () => {
  it("shows support (call + WhatsApp) and sends no reset code", () => {
    expect(page).toContain("tel:${APP_CONFIG.supportPhone}");
    expect(page).toContain("waLink(APP_CONFIG.supportWhatsapp");
    expect(page).not.toContain("requestResetCode");
  });
  it("has Arabic and English copy", () => {
    expect(dict.ar.supportResetDesc).toContain("كلّم الدعم أو الأدمن");
    for (const k of ["supportResetTitle", "callSupport", "whatsappSupport"] as const) expect(dict.en[k]).toBeTruthy();
  });
});
