import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getItem, setItem } from "./storage";

const dict = {
  ar: {
    tagline: "إدارة محلك وطلباتك من مكان واحد",
    next: "التالي", skip: "تخطي", start: "ابدأ الآن",
    ob1t: "استقبل طلباتك فورًا", ob1d: "إشعار بصوت عالي مع كل طلب جديد عشان متفوتش ولا طلب.",
    ob2t: "تحكم في المنيو", ob2d: "ضيف منتجاتك وعدّل الأسعار والصور، وامسح الباركود بالكاميرا.",
    ob3t: "تابع أداء محلك", ob3d: "مبيعاتك وطلباتك وتقاريرك في لوحة تحكم واضحة.",
    loginTitle: "تسجيل دخول التاجر", loginDesc: "ادخل برقم الموبايل وكلمة المرور الخاصة بحساب محلك على أهو.",
    login: "تسجيل الدخول", register: "عندك محل؟ سجّل معانا",
    orders: "الطلبات", products: "المنتجات", dashboard: "الرئيسية", notifications: "الإشعارات", settings: "الإعدادات",
    offline: "مفيش اتصال بالإنترنت", offlineDesc: "اتأكد من الاتصال وحاول تاني.", retry: "إعادة المحاولة",
    loading: "جاري التحميل…", back: "رجوع", refresh: "تحديث", share: "مشاركة", scan: "مسح باركود",
    scanOnlyApp: "مسح الباركود متاح داخل تطبيق الموبايل", scanned: "تم مسح الكود",
    noNotif: "مفيش إشعارات لسه", noNotifDesc: "هتظهر هنا الطلبات الجديدة وتحديثاتها.", markAll: "تحديد الكل كمقروء",
    language: "اللغة", sound: "صوت إشعار الطلبات", biometric: "قفل بالبصمة / Face ID", enableNotif: "تفعيل الإشعارات",
    privacy: "سياسة الخصوصية", terms: "الشروط والأحكام", support: "تواصل مع الدعم", version: "الإصدار",
    logout: "تسجيل الخروج", deleteAccount: "حذف الحساب",
    deleteConfirm: "هل أنت متأكد؟ سيتم إرسال طلب حذف حسابك وكل بياناتك نهائيًا خلال 7 أيام.",
    cancel: "إلغاء", confirm: "تأكيد", deleteSent: "تم إرسال طلب الحذف وتسجيل خروجك",
    unlock: "افتح التطبيق", unlockDesc: "استخدم البصمة أو Face ID للمتابعة", general: "عام", account: "الحساب", about: "عن التطبيق",
    bioUnavailable: "البصمة غير متاحة على هذا الجهاز", notifOnlyApp: "الإشعارات متاحة داخل تطبيق الموبايل",
  },
  en: {
    tagline: "Run your store and orders in one place",
    next: "Next", skip: "Skip", start: "Get started",
    ob1t: "Get orders instantly", ob1d: "Loud alerts for every new order so you never miss one.",
    ob2t: "Manage your menu", ob2d: "Add products, update prices and photos, scan barcodes with your camera.",
    ob3t: "Track performance", ob3d: "Sales, orders and reports in a clear dashboard.",
    loginTitle: "Merchant sign in", loginDesc: "Use the phone number and password of your AHO store account.",
    login: "Sign in", register: "Own a store? Join us",
    orders: "Orders", products: "Products", dashboard: "Home", notifications: "Alerts", settings: "Settings",
    offline: "No internet connection", offlineDesc: "Check your connection and try again.", retry: "Retry",
    loading: "Loading…", back: "Back", refresh: "Refresh", share: "Share", scan: "Scan barcode",
    scanOnlyApp: "Barcode scanning is available in the mobile app", scanned: "Code scanned",
    noNotif: "No notifications yet", noNotifDesc: "New orders and updates will appear here.", markAll: "Mark all as read",
    language: "Language", sound: "Order alert sound", biometric: "Biometric lock", enableNotif: "Enable notifications",
    privacy: "Privacy policy", terms: "Terms & conditions", support: "Contact support", version: "Version",
    logout: "Log out", deleteAccount: "Delete account",
    deleteConfirm: "Are you sure? A request to permanently delete your account and data will be processed within 7 days.",
    cancel: "Cancel", confirm: "Confirm", deleteSent: "Deletion request sent and you were logged out",
    unlock: "Unlock app", unlockDesc: "Use fingerprint or Face ID to continue", general: "General", account: "Account", about: "About",
    bioUnavailable: "Biometrics not available on this device", notifOnlyApp: "Notifications are available in the mobile app",
  },
};
export type Lang = keyof typeof dict;
export type TKey = keyof typeof dict.ar;

const Ctx = createContext<{ lang: Lang; t: (k: TKey) => string; setLang: (l: Lang) => void }>({
  lang: "ar", t: (k) => dict.ar[k], setLang: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  useEffect(() => { getItem("lang").then((l) => { if (l === "en" || l === "ar") setLangState(l); }); }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (l: Lang) => { setLangState(l); void setItem("lang", l); };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
