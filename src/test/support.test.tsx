import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ tx: (s: string) => s, lang: "ar" }) }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: () => React.ReactNode }) => ({ options }),
}));
vi.mock("@/components/PageHeader", () => ({ PageHeader: () => null }));

import { Route } from "@/routes/support";
import { APP_CONFIG } from "@/config/app";
import { translateInterface } from "@/lib/interface-language";

describe("exclusive merchant support contacts", () => {
  afterEach(cleanup);

  it("uses only the approved email and Egyptian phone number", () => {
    expect(APP_CONFIG.supportEmail).toBe("support@aho-eg.com");
    expect(APP_CONFIG.supportPhone).toBe("01114300074");
    expect(APP_CONFIG.supportWhatsapp).toBe("01114300074");
  });

  it("opens direct call, WhatsApp and email actions without a contact web page", () => {
    const Component = Route.options.component;
    if (!Component) throw new Error("Missing support page");
    render(<Component />);

    expect(screen.getByRole("link", { name: /اتصل بالدعم/ })).toHaveAttribute("href", "tel:01114300074");
    expect(screen.getByRole("link", { name: /واتساب الدعم/ })).toHaveAttribute("href", "https://wa.me/201114300074");
    expect(screen.getByRole("link", { name: "راسلنا على الإيميل" })).toHaveAttribute("href", "mailto:support@aho-eg.com");
    expect(document.querySelector('a[href*="aho-eg.com/contact"]')).toBeNull();
  });

  it("keeps the new support actions fully English", () => {
    expect(translateInterface("اتصل بالدعم", "en")).toBe("Call support");
    expect(translateInterface("واتساب الدعم", "en")).toBe("WhatsApp support");
  });
});
