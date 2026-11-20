import growth from "@/assets/merchant-growth.jpg.asset.json";
import pharmacy from "@/assets/merchant-pharmacy.jpg.asset.json";
import categories from "@/assets/merchant-categories.jpg.asset.json";
import coverage from "@/assets/merchant-coverage.jpg.asset.json";

const ORIGIN = "https://aho-merchant-app.aho-server.online";
const abs = (u: string) => (u.startsWith("http") ? u : ORIGIN + u);

export const PROMOS = [
  { src: abs(growth.url), alt: "صاحب مطعم يعرض نمو مبيعاته مع أهو" },
  { src: abs(pharmacy.url), alt: "صيدلي يسلّم طلب لمندوب أهو" },
  { src: abs(categories.url), alt: "مطاعم وبقالة وصيدليات على أهو" },
  { src: abs(coverage.url), alt: "تغطية توصيل أهو في كل حتة" },
];
