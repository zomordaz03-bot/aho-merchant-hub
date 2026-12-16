import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dict } from "@/lib/i18n";

const page = readFileSync(join(__dirname, "../routes/forgot-password.tsx"), "utf8");

describe("merchant password reset", () => {
  it("a phone number goes to support (call + WhatsApp), never sends a code", () => {
    expect(page).toContain('if (isPhone(v)) { setError(""); return setStep("support"); }');
    expect(page).toContain("tel:${APP_CONFIG.supportPhone}");
    expect(page).toContain("waLink(APP_CONFIG.supportWhatsapp");
  });
  it("has Arabic and English copy", () => {
    for (const k of ["supportResetTitle", "supportResetDesc", "callSupport", "whatsappSupport"] as const) {
      expect(dict.ar[k]).toBeTruthy();
      expect(dict.en[k]).toBeTruthy();
    }
  });
});
