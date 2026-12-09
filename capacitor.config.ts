import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ahoeg.merchant",
  appName: "AHO Partner",
  webDir: "dist/client",
  // Bundle the merchant interface locally; API requests use the shared Aho server.
  server: { androidScheme: "https" },
  plugins: {
    SplashScreen: { launchShowDuration: 0, launchFadeOutDuration: 0, backgroundColor: "#1D4ED8", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};
export default config;
