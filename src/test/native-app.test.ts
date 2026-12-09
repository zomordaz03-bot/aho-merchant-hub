import { describe, expect, it } from "vitest";
import config from "../../capacitor.config";
import { merchantAppLink, merchantStartPath } from "@/lib/app-navigation";

describe("Bundled merchant app", () => {
  it("opens first-time users directly at sign-in with no onboarding", () => {
    expect(merchantStartPath(null)).toBe("/login");
    expect(merchantStartPath(JSON.stringify({ user: { role: "store" }, tokens: { accessToken: "abc" } }))).toBe("/app/dashboard");
  });
  it("does not hold the native launch screen or its fade animation", () => {
    expect(config.plugins?.['SplashScreen']?.['launchShowDuration']).toBe(0);
    expect(config.plugins?.['SplashScreen']?.['launchFadeOutDuration']).toBe(0);
  });
  it("loads local screens rather than the external portal", () => {
    expect(config.webDir).toBe("dist/client");
    expect(config.server?.url).toBeUndefined();
    expect(config.server?.allowNavigation).toBeUndefined();
  });
  it("starts signed-out merchants at the single login", () => {
    expect(merchantStartPath(null)).toBe("/login");
    expect(merchantStartPath("broken")).toBe("/login");
    expect(merchantStartPath(JSON.stringify({ user: { role: "customer" }, tokens: { accessToken: "abc" } }))).toBe("/login");
  });
  it("restores a saved merchant session to the local dashboard", () => {
    expect(merchantStartPath(JSON.stringify({ user: { role: "store" }, tokens: { accessToken: "abc" } }))).toBe("/app/dashboard");
  });
  it("maps official order and product links to local screens", () => {
    expect(merchantAppLink("https://www.aho-eg.com/dashboard/store/orders/123")).toEqual({ to: "/app/orders", order: "123" });
    expect(merchantAppLink("https://aho-eg.com/dashboard/store/products")).toEqual({ to: "/app/products" });
  });
  it("rejects untrusted hosts and unrelated paths", () => {
    expect(merchantAppLink("https://evil.example/dashboard/store/orders/123")).toBeNull();
    expect(merchantAppLink("http://www.aho-eg.com/dashboard/store")).toBeNull();
    expect(merchantAppLink("https://www.aho-eg.com/dashboard/storehouse")).toBeNull();
  });
});