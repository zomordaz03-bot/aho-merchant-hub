import { Button } from "@/components/ui/button";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider, useI18n } from "@/lib/i18n";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { merchantAppLink, merchantStartPath } from "@/lib/app-navigation";
import { getItem, setItem } from "@/lib/storage";
import { applyAppearance, type FontScale, type Theme } from "@/lib/merchant-pro";

function NotFoundComponent() { return <I18nProvider><LocalizedNotFound /></I18nProvider>; }
function LocalizedNotFound() {
  const { tx, lang } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir={lang === "en" ? "ltr" : "rtl"}>
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">{tx("الصفحة غير موجودة")}</h2>
        <Link to="/" className="mt-6 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-bold text-primary-foreground">{tx("الرئيسية")}</Link>
      </div>
    </div>
  );
}

function ErrorComponent(props: ErrorComponentProps) { return <I18nProvider><LocalizedError {...props} /></I18nProvider>; }
function LocalizedError({ error, reset }: ErrorComponentProps) {
  const { tx, lang } = useI18n();
  const router = useRouter();
  useEffect(() => {
    void Promise.all([getItem("theme"), getItem("fontScale")]).then(([t, f]) =>
      applyAppearance((t as Theme) || "system", (f as FontScale) || "normal"));
  }, []);
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir={lang === "en" ? "ltr" : "rtl"}>
      <div className="max-w-md text-center">
        <h1 className="text-xl font-bold">{tx("حصلت مشكلة")}</h1>
        <p className="mt-2 text-muted-foreground">{tx("حاول تاني أو ارجع للرئيسية.")}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => { router.invalidate(); reset(); }} className="h-12 rounded-xl bg-primary px-6 font-bold text-primary-foreground">{tx("إعادة المحاولة")}</Button>
          <a href="/" className="flex h-12 items-center rounded-xl border border-input px-6 font-bold">{tx("الرئيسية")}</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#1D4ED8" },
      { title: "AHO Partner — AHO Partner" },
      { name: "description", content: "تطبيق التجار على منصة أهو لإدارة الطلبات والمنتجات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    // Keep native navigation in the bundled app, including cold-start HTTPS links.
    let active = true;
    let cleanup: (() => void) | undefined;
    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");
      const openLink = async (url: string) => {
        const target = merchantAppLink(url);
        if (!target || !active) return;
        if (merchantStartPath(await getItem("session")) === "/login") {
          await setItem("pendingAppLink", url);
          if (active) void router.navigate({ to: "/login", replace: true });
        } else if (active) void router.navigate({ to: target.to, search: { order: target.order } });
      };
      const b = await App.addListener("backButton", () => {
        const dialog = document.querySelector('[role="dialog"], [role="alertdialog"]');
        if (dialog) {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          return;
        }
        const p = window.location.pathname;
        if (["/app/dashboard", "/login", "/onboarding", "/"].includes(p)) void App.minimizeApp();
        else if (["/app/orders", "/app/products", "/app/notifications", "/app/settings"].includes(p)) void router.navigate({ to: "/app/dashboard", replace: true });
        else if (window.history.length > 1) router.history.back();
        else void router.navigate({ to: p === "/forgot-password" || p === "/register" ? "/login" : "/app/settings" });
      });
      const d = await App.addListener("appUrlOpen", ({ url }) => {
        void openLink(url);
      });
      cleanup = () => { b.remove(); d.remove(); };
      if (!active) { cleanup(); return; }
      const launch = await App.getLaunchUrl();
      if (launch) await openLink(launch.url);
    })();
    return () => { active = false; cleanup?.(); };
  }, [router]);
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <Outlet />
        <Toaster position="top-center" />
      </I18nProvider>
    </QueryClientProvider>
  );
}
