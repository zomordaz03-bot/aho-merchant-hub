import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BellRing, PackagePlus, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { setItem } from "@/lib/storage";
import { tap } from "@/lib/native";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [
    { title: "مرحبًا بك — أهو للتجار" }, { name: "description", content: "تعرّف على مميزات تطبيق التجار." },
    { property: "og:title", content: "مرحبًا بك — أهو للتجار" }, { property: "og:description", content: "تعرّف على مميزات تطبيق التجار." },
  ] }),
  component: Onboarding,
});

function Onboarding() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const slides = [
    { Icon: BellRing, title: t("ob1t"), desc: t("ob1d") },
    { Icon: PackagePlus, title: t("ob2t"), desc: t("ob2d") },
    { Icon: BarChart3, title: t("ob3t"), desc: t("ob3d") },
  ];
  const finish = async () => { await setItem("onboarded", "1"); navigate({ to: "/login", replace: true }); };
  const s = slides[i]!;
  return (
    <main className="safe-top safe-bottom flex min-h-screen flex-col bg-background px-6">
      <div className="flex justify-end pt-2"><Button variant="ghost" className="h-11" onClick={finish}>{t("skip")}</Button></div>
      <div key={i} className="animate-pop flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="rounded-[2.5rem] bg-accent p-10"><s.Icon className="size-20 text-primary" strokeWidth={1.6} /></div>
        <h1 className="text-3xl font-extrabold">{s.title}</h1>
        <p className="max-w-xs text-lg text-muted-foreground">{s.desc}</p>
      </div>
      <div className="flex justify-center gap-2 pb-6">
        {slides.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all ${k === i ? "w-8 bg-primary" : "w-2 bg-border"}`} />)}
      </div>
      <Button size="lg" className="mb-6 h-14 text-lg font-bold" onClick={() => { void tap(); i < 2 ? setI(i + 1) : finish(); }}>
        {i < 2 ? t("next") : t("start")}
      </Button>
    </main>
  );
}
