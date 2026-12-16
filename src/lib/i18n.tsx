import { translateInterface, translateError } from "./interface-language";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getItem, setItem } from "./storage";

export const dict = {
  ar: {
    revokeWarning: "تم تسجيل خروجك من الجهاز، لكن إلغاء الجلسة على السيرفر لم يتأكد.",
    sortFailed: "الترتيب ماتحفظش. رجعنا الترتيب السابق؛ حاول تاني لما الاتصال يرجع.",
    rejectOrder: "رفض الطلب", chooseRejectReason: "اختار سبب الرفض قبل التأكيد.", rejectReason: "سبب الرفض", reasonStock: "صنف خلص", reasonBusy: "زحمة جدًا", reasonClosing: "المحل هيقفل", reasonDistance: "العنوان بعيد", reasonOther: "سبب تاني",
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
    language: "اللغة", sound: "صوت إشعار الطلبات", enableNotif: "تفعيل الإشعارات",
    privacy: "سياسة الخصوصية", terms: "الشروط والأحكام", support: "تواصل مع الدعم", version: "الإصدار",
    logout: "تسجيل الخروج", deleteAccount: "حذف الحساب",
    deleteConfirm: "هل أنت متأكد؟ سيتم إرسال طلب حذف حسابك وكل بياناتك نهائيًا خلال 7 أيام.",
    cancel: "إلغاء", confirm: "تأكيد", deleteSent: "تم إرسال طلب الحذف وتسجيل خروجك",
    general: "عام", account: "الحساب", about: "عن التطبيق",
    idLabel: "رقم الموبايل أو الإيميل", password: "كلمة المرور", forgot: "نسيت كلمة المرور؟", or: "أو", togglePass: "إظهار/إخفاء كلمة المرور",
    fillAll: "من فضلك اكمل كل البيانات المطلوبة.", genericError: "حدث خطأ، حاول مرة أخرى.",
    forgotTitle: "استعادة كلمة المرور", forgotDesc: "اكتب إيميل حساب محلك وهنبعتلك كود تحقق. لو حسابك برقم الموبايل بس، اكتب الرقم وهنوصلك بالدعم.",
    supportResetTitle: "استعادة كلمة المرور من الدعم", supportResetDesc: "حسابات المحلات برقم الموبايل بيديرها فريق أهو. كلّم الدعم أو ابعت واتساب، والأدمن هيعملك كلمة مرور جديدة.", callSupport: "اتصل بالدعم", whatsappSupport: "واتساب الدعم", useEmailInstead: "عندي إيميل على الحساب", supportResetMsg: "محتاج أغيّر كلمة مرور حساب المحل. رقم الحساب:", codeSent: "لو الحساب موجود، هيوصلك كود من 6 أرقام.",
    badId: "اكتب رقم موبايل (01xxxxxxxxx) أو إيميل صحيح.", badCode: "اكتب كود التحقق المكوّن من 6 أرقام.", shortPass: "كلمة المرور لازم تكون 8 أحرف على الأقل.", passMismatch: "تأكيد كلمة المرور مش مطابق.",
    code: "كود التحقق", newPassword: "كلمة المرور الجديدة", confirmPassword: "تأكيد كلمة المرور", sendCode: "إرسال الكود", savePassword: "حفظ كلمة المرور",
    resend: "إعادة إرسال الكود", resendIn: "إعادة الإرسال بعد", changeId: "تغيير الرقم", resetDone: "تم تغيير كلمة المرور", resetDoneDesc: "سجّل دخولك دلوقتي بكلمة المرور الجديدة.",
    regTitle: "سجّل محلك على أهو", regDesc: "ابعت بياناتك وفريق أهو هيكلمك لتفعيل حساب محلك.", regDone: "استلمنا طلبك", backToLogin: "الرجوع لتسجيل الدخول",
    storeName: "اسم المحل", ownerName: "اسم صاحب المحل", bizType: "نوع النشاط", phone: "رقم الموبايل", whatsapp: "رقم واتساب", sameAsPhone: "نفس رقم الموبايل لو سبته فاضي", city: "المدينة / المنطقة",
    badPhone: "اكتب رقم موبايل مصري صحيح، مثال 01012345678.", sendRequest: "إرسال طلب الانضمام",
    type_restaurant: "مطعم", type_market: "سوبر ماركت / بقالة", type_pharmacy: "صيدلية", type_cafe: "كافيه", type_bakery: "مخبز / حلويات", type_other: "نشاط آخر",
    notifOnlyApp: "الإشعارات متاحة داخل تطبيق الموبايل",
  },
  en: {
    revokeWarning: "You were signed out locally, but server session revocation could not be confirmed.",
    sortFailed: "Order was not saved. Previous order restored; retry when connected.",
    rejectOrder: "Reject order", chooseRejectReason: "Select a reason before confirming.", rejectReason: "Rejection reason", reasonStock: "Item sold out", reasonBusy: "Too busy", reasonClosing: "Store closing", reasonDistance: "Address too far", reasonOther: "Other reason",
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
    language: "Language", sound: "Order alert sound", enableNotif: "Enable notifications",
    privacy: "Privacy policy", terms: "Terms & conditions", support: "Contact support", version: "Version",
    logout: "Log out", deleteAccount: "Delete account",
    deleteConfirm: "Are you sure? A request to permanently delete your account and data will be processed within 7 days.",
    cancel: "Cancel", confirm: "Confirm", deleteSent: "Deletion request sent and you were logged out",
    general: "General", account: "Account", about: "About",
    idLabel: "Phone or email", password: "Password", forgot: "Forgot password?", or: "or", togglePass: "Show/hide password",
    fillAll: "Please fill in all required fields.", genericError: "Something went wrong, try again.",
    forgotTitle: "Reset password", forgotDesc: "Enter your store account email and we'll send a verification code. If your account uses a phone number only, enter it and we'll connect you to support.",
    supportResetTitle: "Reset through support", supportResetDesc: "Phone-only store accounts are managed by the AHO team. Call or WhatsApp support and an admin will set a new password for you.", callSupport: "Call support", whatsappSupport: "WhatsApp support", useEmailInstead: "My account has an email", supportResetMsg: "I need to reset my store account password. Account number:", codeSent: "If the account exists, you'll get a 6-digit code.",
    badId: "Enter a valid phone (01xxxxxxxxx) or email.", badCode: "Enter the 6-digit code.", shortPass: "Password must be at least 8 characters.", passMismatch: "Passwords don't match.",
    code: "Verification code", newPassword: "New password", confirmPassword: "Confirm password", sendCode: "Send code", savePassword: "Save password",
    resend: "Resend code", resendIn: "Resend in", changeId: "Change number", resetDone: "Password changed", resetDoneDesc: "Sign in now with your new password.",
    regTitle: "List your store on AHO", regDesc: "Send your details and the AHO team will call you to activate your store.", regDone: "Request received", backToLogin: "Back to sign in",
    storeName: "Store name", ownerName: "Owner name", bizType: "Business type", phone: "Phone number", whatsapp: "WhatsApp number", sameAsPhone: "Same as phone if left empty", city: "City / area",
    badPhone: "Enter a valid Egyptian mobile, e.g. 01012345678.", sendRequest: "Send request",
    type_restaurant: "Restaurant", type_market: "Supermarket / grocery", type_pharmacy: "Pharmacy", type_cafe: "Cafe", type_bakery: "Bakery / sweets", type_other: "Other",
    notifOnlyApp: "Notifications are available in the mobile app",
  },
};
export type Lang = keyof typeof dict;
export type TKey = keyof typeof dict.ar;

const Ctx = createContext<{ lang: Lang; t: (k: TKey) => string; tx: (text: string) => string; te: (text: string) => string; setLang: (l: Lang) => void }>({
  lang: "ar", t: (k) => dict.ar[k], tx: (text) => text, te: (text) => text, setLang: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const [ready, setReady] = useState(false);
  useEffect(() => { void getItem("lang").then((l) => { if (l === "en" || l === "ar") setLangState(l); }).catch(() => {}).finally(() => setReady(true)); }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (l: Lang) => { setLangState(l); void setItem("lang", l); };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k], tx: (text) => translateInterface(text, lang), te: (text) => translateError(text, lang) }}>{ready ? children : null}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
