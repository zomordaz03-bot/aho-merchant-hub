import { describe, expect, it } from "vitest";
import config from "../../capacitor.config";
import { APP_CONFIG, portalUrl } from "@/config/app";

describe("Official merchant portal shell", () => {
  it("opens the requested original merchant dashboard", () => {
    expect(config.server?.url).toBe("https://www.aho-eg.com/dashboard/store");
    expect(config.server?.url).toBe(portalUrl(APP_CONFIG.portal.dashboard));
  });

  it("keeps both official portal hosts inside the WebView", () => {
    expect(config.server?.allowNavigation).toEqual(["www.aho-eg.com", "aho-eg.com"]);
  });
});