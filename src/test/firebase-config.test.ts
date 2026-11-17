import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_CONFIG } from "@/config/app";

const android = JSON.parse(readFileSync("android/app/google-services.json", "utf8"));
const ios = readFileSync("native-config/ios/GoogleService-Info.plist", "utf8");

describe("Merchant Firebase configuration", () => {
  it("contains an Android client for the merchant application", () => {
    const merchant = android.client.find((client: { client_info: { android_client_info: { package_name: string } } }) =>
      client.client_info.android_client_info.package_name === "com.ahoeg.merchant");
    expect(merchant?.client_info.android_client_info.package_name).toBe("com.ahoeg.merchant");
  });
  it("uses the merchant iOS bundle identifier", () => {
    expect(ios.match(/<key>BUNDLE_ID<\/key>\s*<string>([^<]+)<\/string>/)?.[1]).toBe("com.ahoeg.merchant");
  });
  it("uses the same Firebase project on both platforms", () => {
    expect(android.project_info.project_id).toBe("allhomeorders-eg");
    expect(ios.match(/<key>PROJECT_ID<\/key>\s*<string>([^<]+)<\/string>/)?.[1]).toBe(android.project_info.project_id);
  });
  it("does not activate legacy registration without a portal-session integration", () => {
    expect(APP_CONFIG.pushEnabled).toBe(false);
  });
});