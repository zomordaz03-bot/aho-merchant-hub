import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy screen: the website login can't keep a session inside the app frame,
// so always use the app's own login screen.
export const Route = createFileRoute("/app/login-portal")({
  head: () => ({ meta: [
    { title: "AHO Partner — الانتقال لتسجيل الدخول" },
    { name: "description", content: "الانتقال إلى تسجيل الدخول لحساب تاجر أهو." },
    { property: "og:title", content: "AHO Partner — تسجيل الدخول" },
    { property: "og:description", content: "تسجيل الدخول لإدارة متجر أهو وطلباته." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => { throw redirect({ to: "/login" }); },
});
