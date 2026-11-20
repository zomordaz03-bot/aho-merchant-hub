import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PROMOS } from "@/lib/promo-images";
import { setItem } from "@/lib/storage";
import { Button } from "@/components/ui/button";

export const ONBOARD_KEY = "onboarding_seen";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [
    { title: "مرحبًا بك في أهو للتجار" },
    { name: "description", content: "تعرّف على مميزات أهو للتجار قبل ما تبدأ." },
    { property: "og:title", content: "مرحبًا بك في أهو للتجار" },
    { property: "og:description", content: "تعرّف على مميزات أهو للتجار قبل ما تبدأ." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const last = i === PROMOS.length - 1;
  const finish = async () => { await setItem(ONBOARD_KEY, "1"); void navigate({ to: "/login", replace: true }); };
  const p = PROMOS[i];
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand text-brand-foreground">
      <div className="safe-top flex justify-end p-4">
        <button type="button" onClick={finish} className="rounded-full bg-brand-foreground/15 px-4 py-1.5 text-sm font-bold">تخطي</button>
      </div>
      <div className="flex flex-1 items-center justify-center px-5">
        {p && <img key={p.src} src={p.src} alt={p.alt} className="animate-pop max-h-[68dvh] w-full rounded-3xl object-contain shadow-2xl" />}
      </div>
      <div className="safe-bottom flex flex-col items-center gap-5 p-6">
        <div className="flex gap-2">{PROMOS.map((x, n) => (
          <button key={x.src} type="button" aria-label={`صورة ${n + 1}`} onClick={() => setI(n)} className={`h-2.5 rounded-full transition-all ${n === i ? "w-7 bg-brand-accent" : "w-2.5 bg-brand-foreground/40"}`} />
        ))}</div>
        <Button size="lg" className="w-full bg-brand-accent text-foreground hover:bg-brand-accent/90" onClick={() => (last ? void finish() : setI(i + 1))}>{last ? "ابدأ دلوقتي" : "التالي"}</Button>
      </div>
    </main>
  );
}
