import growth from "@/assets/merchant-restaurant-clear.webp.asset.json";
import pharmacy from "@/assets/merchant-pharmacy-clear.webp.asset.json";
import categories from "@/assets/merchant-grocery-clear.webp.asset.json";

const ORIGIN = "https://aho-merchant-app.aho-server.online";
const abs = (u: string) => (u.startsWith("http") ? u : ORIGIN + u);

export const PROMOS = [
  { src: abs(growth.url), alt: "صاحب مطعم يعرض نمو مبيعاته مع أهو", title: "محلك على أهو", description: "كبر مبيعاتك ووصل لعملاء أكتر." },
  { src: abs(pharmacy.url), alt: "صيدلي يسلّم طلب لمندوب أهو", title: "طلباتك توصل بأمان", description: "جهز الطلب وسيب التوصيل لمندوب أهو." },
  { src: abs(categories.url), alt: "مطاعم وبقالة وصيدليات على أهو", title: "كل نشاط له مكان", description: "مطاعم وبقالة وصيدليات، كلهم على أهو." },
  { src: abs(pharmacy.url), alt: "تغطية توصيل أهو في كل حتة", title: "استقبل طلباتك فورًا", description: "تابع أداء محلك" },
];
