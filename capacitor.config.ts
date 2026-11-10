import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ahoeg.merchant",
  appName: "أهو للتجار",
  webDir: "dist/client",
  server: { androidScheme: "https", allowNavigation: ["www.aho-eg.com", "aho-eg.com"] },
  plugins: {
    SplashScreen: { launchShowDuration: 1500, backgroundColor: "#1c1a17", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};
export default config;
