export const ONBOARD_KEY = "onboarding_seen";

/** Stored sessions are checked structurally; the server remains authoritative on expiry. */
export function merchantStartPath(raw: string | null): "/login" | "/app/dashboard" {
  try {
    const session = JSON.parse(raw || "null");
    return session?.user?.role === "store" && typeof session?.tokens?.accessToken === "string" && session.tokens.accessToken.length > 0
      ? "/app/dashboard" : "/login";
  } catch { return "/login"; }
}

export function merchantAppLink(value: string): { to: "/app/dashboard" | "/app/orders" | "/app/products" | "/app/settings"; order?: string | undefined } | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["www.aho-eg.com", "aho-eg.com"].includes(url.hostname) || url.port) return null;
    const path = url.pathname.replace(/\/$/, "");
    if (path === "/dashboard/store") return { to: "/app/dashboard" };
    if (path === "/dashboard/store/products") return { to: "/app/products" };
    if (["/dashboard/store/settings", "/dashboard/store/account"].includes(path)) return { to: "/app/settings" };
    const match = path.match(/^\/dashboard\/store\/orders(?:\/([a-zA-Z0-9_-]+))?$/);
    if (match) return { to: "/app/orders", order: match[1] || url.searchParams.get("order") || undefined };
    return null;
  } catch { return null; }
}