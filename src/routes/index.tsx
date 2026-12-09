import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { merchantStartPath } from "@/lib/app-navigation";
import { getItem } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
    { title: "AHO Partner — إدارة محلك وطلباتك" },
    { name: "description", content: "تطبيق التجار على منصة أهو: استقبل الطلبات وأدِر منتجاتك من موبايلك." },
    { property: "og:title", content: "AHO Partner" },
    { property: "og:description", content: "استقبل الطلبات وأدِر منتجاتك من موبايلك." },
  ] }),
  component: Startup,
});

function Startup() {
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    void getItem("session").then((session) => {
      if (active) void navigate({ to: merchantStartPath(session), replace: true });
    }).catch(() => { if (active) void navigate({ to: "/login", replace: true }); });
    return () => { active = false; };
  }, [navigate]);
  return null;
}
