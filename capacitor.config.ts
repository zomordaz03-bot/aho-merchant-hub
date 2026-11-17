import type { CapacitorConfig } from "@capacitor/cli";
import { APP_CONFIG, portalUrl } from "./src/config/app";

const config: CapacitorConfig = {
  appId: "com.ahoeg.merchant",
  appName: "أهو للتجار",
  webDir: "dist/client",
  // Load the official portal as the top-level WebView so its own login/session is used.
  server: { url: portalUrl(APP_CONFIG.portal.dashboard), androidScheme: "https", allowNavigation: ["www.aho-eg.com", "aho-eg.com"] },
  plugins: {
    SplashScreen: { launchShowDuration: 1500, backgroundColor: "#1D4ED8", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};
export default config;
