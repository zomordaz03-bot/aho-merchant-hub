import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { setItem } from "@/lib/storage";
import { tap } from "@/lib/native";
import merchantGrowth from "@/assets/merchant-growth.jpg.asset.json";
import merchantPharmacy from "@/assets/merchant-pharmacy.jpg.asset.json";
import merchantCategories from "@/assets/merchant-categories.jpg.asset.json";
import merchantCoverage from "@/assets/merchant-coverage.jpg.asset.json";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
    { property: "og:image", content: merchantGrowth.url }, { name: "twitter:image", content: merchantGrowth.url },
    { title: "مرحبًا بك — أهو للتجار" }, { name: "description", content: "تعرّف على مميزات تطبيق التجار." },
    { property: "og:title", content: "مرحبًا بك — أهو للتجار" }, { property: "og:description", content: "تعرّف على مميزات تطبيق التجار." },
  ] }),
  component: Onboarding,
});

function Onboarding() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const slides = [
    { image: merchantGrowth.url, alt: lang === "ar" ? "صاحب مطعم يعرض نمو مبيعاته عبر أهو" : "A restaurant owner showing sales growth with AHO" },
    { image: merchantPharmacy.url, alt: lang === "ar" ? "صيدلية وشريك توصيل من شبكة أهو" : "A pharmacy and delivery partner from the AHO network" },
    { image: merchantCategories.url, alt: lang === "ar" ? "مطعم وبقالة وصيدلية على تطبيق أهو" : "Restaurant, grocery and pharmacy categories on AHO" },
    { image: merchantCoverage.url, alt: lang === "ar" ? "توصيل طلبات أهو إلى أحياء متعددة" : "AHO deliveries reaching neighborhoods across the city" },
  ];
  const finish = async () => { await setItem("onboarded", "1"); navigate({ to: "/login", replace: true }); };
  const s = slides[i] ?? slides[0];
  if (!s) return null;
  return (
    <main className="safe-top safe-bottom flex h-dvh flex-col bg-background px-4">
      <div className="flex justify-end pt-2"><Button variant="ghost" className="h-11" onClick={finish}>{t("skip")}</Button></div>
      <div key={i} className="animate-pop flex min-h-0 flex-1 items-center justify-center py-2">
        <img src={s.image} alt={s.alt} className="max-h-full max-w-full rounded-md object-contain" />
      </div>
      <div className="flex justify-center gap-2 py-3" aria-label={`${i + 1} / ${slides.length}`}>
        {slides.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all ${k === i ? "w-8 bg-brand-accent" : "w-2 bg-border"}`} />)}
      </div>
      <Button size="lg" className="mb-4 h-14 shrink-0 text-lg font-bold" onClick={() => { void tap(); i < slides.length - 1 ? setI(i + 1) : finish(); }}>
        {i < slides.length - 1 ? t("next") : t("start")}
      </Button>
    </main>
  );
}
