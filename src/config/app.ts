// Single place to change portal URL, brand and support contacts.
export const APP_CONFIG = {
  appName: "AHO Partner",
  appNameAr: "AHO Partner",
  version: "1.0.11",
  portalOrigin: "https://www.aho-eg.com",
  portal: {
    dashboard: "/dashboard/store",
    orders: "/dashboard/store/orders",
    products: "/dashboard/store/products",
    login: "/login?next=%2Fdashboard%2Fstore",
  },
  privacyPolicy: "/privacy/merchant",
  website: "https://www.aho-eg.com",
  // Shared Aho backend (same server as the customer and rider apps).
  apiBase: "https://www.aho-eg.com/api",
  appServiceOrigin: "https://aho-merchant-app.aho-server.online",
  supportEmail: "support@aho-eg.com",
  supportPhone: "01114300074",
  supportWhatsapp: "01114300074",
  // Backend endpoint that stores device push tokens (POST {token, platform}).
  // Turn on only after google-services.json (Firebase) is inside the Android build, else Android crashes on register.
  pushEnabled: false,
  pushRegisterEndpoint: "https://www.aho-eg.com/api/store/device-tokens",
};
export const portalUrl = (path: string) => APP_CONFIG.portalOrigin + path;
