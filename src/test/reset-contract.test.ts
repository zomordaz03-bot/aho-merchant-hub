import { expect, it } from "vitest";
import { forgotPasswordBody, normalizeResetCode, parseResetTarget, resetDelay, resetPasswordBody } from "../lib/password-reset";

it("normalizes login identifiers and uses WhatsApp only for phones", () => {
  const phone = parseResetTarget("+٢٠ ١٠ ١٢٣٤ ٥٦٧٨")!;
  const payload = { phone: "01012345678", channel: "whatsapp" };
  expect(forgotPasswordBody(phone)).toEqual(payload);
  expect(resetPasswordBody(phone, "123456", "example1")).toEqual({ ...payload, code: "123456", newPassword: "example1" });
  expect(forgotPasswordBody(parseResetTarget(" A@Example.com ")!)).toEqual({ email: "a@example.com" });
  expect(parseResetTarget("01312345678")).toBeNull();
});

it("accepts mixed digits, preserving leading zeroes", () => {
  expect(normalizeResetCode("٠1۲-٣۴۵7")).toBe("012345");
});

it("waits at least a minute and respects longer server delays", () => {
  expect([undefined, 0, 45, 90.1, NaN].map(resetDelay)).toEqual([60, 60, 60, 91, 60]);
});

import { vi } from "vitest";
import { requestResetCode, resetPassword } from "../lib/auth";

it("uses the normalized phone on both calls and surfaces logical failures", async () => {
  const send = vi.fn()
    .mockResolvedValueOnce(Response.json({ data: { resendAfterSeconds: 90 } }))
    .mockResolvedValueOnce(Response.json({ success: false, reason: "OTP_INVALID" }));
  vi.stubGlobal("fetch", send);
  try {
    expect((await requestResetCode("+٢٠١٠١٢٣٤٥٦٧٨")).resend).toBe(90);
    await expect(resetPassword("01012345678", "123456", "example1")).rejects.toThrow("الكود غلط");
    for (const [, init] of send.mock.calls) {
      expect(JSON.parse(init.body)).toMatchObject({ phone: "01012345678", channel: "whatsapp" });
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
