// Single place to change portal URL, brand and support contacts.
export const APP_CONFIG = {
  appName: "AHO Merchant",
  appNameAr: "أهو للتجار",
  version: "1.0.0",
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
  apiBase: "https://aho-psi.vercel.app/api",
  supportEmail: "support@aho-eg.com",
  supportWhatsapp: "",
  // Backend endpoint that stores device push tokens (POST {token, platform}).
  // Turn on only after google-services.json (Firebase) is inside the Android build, else Android crashes on register.
  pushEnabled: false,
  pushRegisterEndpoint: "https://aho-psi.vercel.app/api/store/device-tokens",
};
export const portalUrl = (path: string) => APP_CONFIG.portalOrigin + path;
