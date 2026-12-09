import { uiEnglish } from "./ui-translations";

export type InterfaceLanguage = "ar" | "en";
export const localeFor = (lang: InterfaceLanguage) => lang === "en" ? "en-US" : "ar-EG";
export const formatMoney = (piasters: number, lang: InterfaceLanguage = "ar") =>
  `${(piasters / 100).toLocaleString(localeFor(lang))} ${lang === "en" ? "EGP" : "ج.م"}`;

/** Only call for interface-owned strings, never for product names or customer messages. */
export function translateInterface(text: string, lang: InterfaceLanguage): string {
  if (lang === "ar") return text;
  const key = text.trim().replace(/\s+/g, " ");
  const known = uiEnglish[key];
  if (known) return known;
  const day = key.match(/^مواعيد يوم (.+) مش صحيحة\.$/);
  if (day?.[1]) return `Invalid opening hours for ${uiEnglish[day[1]] ?? "this day"}.`;
  const addon = key.match(/^سعر الإضافة «(.+)» مش صحيح\.$/);
  if (addon?.[1]) return `Invalid price for add-on “${addon[1]}”.`;
  return text;
}

/** Unknown server errors must not leak untranslated system text into English UI. */
export function translateError(text: string, lang: InterfaceLanguage): string {
  const translated = translateInterface(text, lang);
  return lang === "en" && translated === text && /[\u0600-\u06ff]/.test(text)
    ? "Could not complete this action. Check your details and try again."
    : translated;
}