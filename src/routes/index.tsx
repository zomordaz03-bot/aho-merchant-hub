import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PROMOS } from "@/lib/promo-images";
import logo from "@/assets/logo.png";
import { merchantStartPath } from "@/lib/app-navigation";
import { getItem } from "@/lib/storage";
import { ONBOARD_KEY } from "@/routes/onboarding";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
    { title: "أهو للتجار — إدارة محلك وطلباتك" },
    { name: "description", content: "تطبيق التجار على منصة أهو: استقبل الطلبات وأدِر منتجاتك من موبايلك." },
    { property: "og:title", content: "أهو للتجار" },
    { property: "og:description", content: "استقبل الطلبات وأدِر منتجاتك من موبايلك." },
  ] }),
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    const started = Date.now();
    void Promise.all([getItem("session"), getItem(ONBOARD_KEY)]).then(([session, seen]) => {
      const to = !session && !seen ? "/onboarding" : merchantStartPath(session);
      const wait = Math.max(0, 2200 - (Date.now() - started));
      setTimeout(() => { if (active) void navigate({ to, replace: true }); }, wait);
    }).catch(() => { if (active) void navigate({ to: "/login", replace: true }); });
    return () => { active = false; };
  }, [navigate]);
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-brand p-8 text-center">
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 opacity-10">
        {PROMOS.map((p) => <img key={p.src} src={p.src} alt="" className="size-full object-cover" />)}
      </div>
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-brand/80 via-brand/95 to-brand" />
      <span aria-hidden="true" className="absolute -end-24 -top-24 size-72 rounded-full bg-brand-accent/20 blur-2xl" />
      <span aria-hidden="true" className="absolute -bottom-28 -start-20 size-80 rounded-full bg-brand-foreground/10" />
      <div className="relative flex flex-col items-center gap-5">
        <div className="relative">
          <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-[2rem] bg-brand-accent/30" />
          <div className="animate-pop relative rounded-[2rem] bg-card p-5 shadow-2xl ring-4 ring-brand-accent"><img src={logo} alt="AHO" className="size-28" /></div>
        </div>
        <h1 className="animate-pop text-4xl font-extrabold text-brand-foreground [animation-delay:.2s]">أهو <span className="text-brand-accent">للتجار</span></h1>
        <p className="animate-pop text-sm text-brand-foreground/80 [animation-delay:.35s]">كبّر مبيعاتك وأنت في مكانك</p>
      </div>
      <div className="safe-bottom absolute inset-x-0 bottom-10 flex justify-center gap-2" aria-label="جاري التحميل">
        {[0, 1, 2].map((n) => <span key={n} className="size-2.5 animate-bounce rounded-full bg-brand-accent" style={{ animationDelay: `${n * 0.15}s` }} />)}
      </div>
    </main>
  );
}
