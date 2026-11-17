import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ahoeg.merchant",
  appName: "أهو للتجار",
  webDir: "dist/client",
  // The app loads its screens from your published Lovable URL (update after publishing / custom domain).
  server: { url: "https://aho-merchant-app.aho-server.online", androidScheme: "https", allowNavigation: ["www.aho-eg.com", "aho-eg.com", "*.lovable.app", "aho-server.online", "*.aho-server.online"] },
  plugins: {
    SplashScreen: { launchShowDuration: 1500, backgroundColor: "#1D4ED8", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};
export default config;
