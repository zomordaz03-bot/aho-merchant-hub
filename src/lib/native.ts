import { Capacitor } from "@capacitor/core";
import { APP_CONFIG } from "@/config/app";
import { getItem, setItem, removeItem } from "./storage";

export const isNative = () => Capacitor.isNativePlatform();

export async function tap() {
  if (!isNative()) return;
  try { const { Haptics, ImpactStyle } = await import("@capacitor/haptics"); await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* */ }
}

export async function shareText(title: string, url: string) {
  try {
    const { Share } = await import("@capacitor/share");
    await Share.share({ title, url });
  } catch {
    if (navigator.share) await navigator.share({ title, url }).catch(() => {});
  }
}

export type InboxItem = { id: string; title: string; body: string; date: string; read: boolean; orderId?: string };
export async function getInbox(): Promise<InboxItem[]> {
  try { return JSON.parse((await getItem("inbox")) || "[]"); } catch { return []; }
}
export async function saveInbox(items: InboxItem[]) {
  await setItem("inbox", JSON.stringify(items.slice(0, 200)));
  window.dispatchEvent(new Event("inbox-changed"));
}

/** Registers for push, sends token to backend, stores incoming notifications in inbox. */
export async function initPush(onOpenOrder: (orderId: string) => void) {
  if (!isNative() || !APP_CONFIG.pushEnabled || await getItem("notificationsEnabled") !== "1") return false;
  const session = await getItem("session");
  const ownerOf = (raw: string | null) => { try { const user = JSON.parse(raw || "null")?.user; return user?.role === "store" ? user.id || user.phone : null; } catch { return null; } };
  const owner = ownerOf(session);
  if (!owner) throw new Error("الجلسة انتهت. سجّل دخولك تاني.");
  const sameOwner = async () => ownerOf(await getItem("session")) === owner && await getItem("notificationsEnabled") === "1";
  const { PushNotifications } = await import("@capacitor/push-notifications");
  const perm = await PushNotifications.requestPermissions();
  if (perm.receive !== "granted") return false;
  if (Capacitor.getPlatform() === "android") await PushNotifications.createChannel({
    id: "orders", name: "New orders", importance: 5, sound: "new_order", vibration: true, visibility: 0,
  });
  await PushNotifications.removeAllListeners();
  let resolveRegistration: (() => void) | undefined;
  let rejectRegistration: ((error: Error) => void) | undefined;
  const registered = new Promise<void>((resolve, reject) => { resolveRegistration = resolve; rejectRegistration = reject; });
  void registered.catch(() => {});
  const timeout = setTimeout(() => rejectRegistration?.(new Error("تعذر تأكيد تسجيل إشعارات الجهاز. حاول تاني.")), 20000);
  try {
  await PushNotifications.addListener("registration", async ({ value }) => {
    try {
      if (!(await sameOwner())) throw new Error("الجلسة انتهت. سجّل دخولك تاني.");
      const { storeApi } = await import("./api");
      await storeApi("/store/device-tokens", { method: "POST", body: JSON.stringify({ token: value, platform: Capacitor.getPlatform() }) });
      if (!(await sameOwner())) throw new Error("الجلسة انتهت. سجّل دخولك تاني.");
      await setItem("pushToken", value);
      resolveRegistration?.();
    } catch { rejectRegistration?.(new Error("تعذر تأكيد تسجيل إشعارات الجهاز. حاول تاني.")); }
  });
  await PushNotifications.addListener("registrationError", () => rejectRegistration?.(new Error("تعذر تأكيد تسجيل إشعارات الجهاز. حاول تاني.")));
  const add = async (n: { id?: string; title?: string; body?: string; data?: Record<string, string> }) => {
    if (!(await sameOwner())) return;
    const items = await getInbox();
    items.unshift({ id: n.id || String(Date.now()), title: n.title || "", body: n.body || "", date: new Date().toISOString(), read: false, ...(n.data?.["orderId"] ? { orderId: String(n.data["orderId"]) } : {}) });
    await saveInbox(items);
  };
  await PushNotifications.addListener("pushNotificationReceived", (n) => { void add(n); void tap(); });
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    void add(notification);
    const id = notification.data?.orderId; if (id) void sameOwner().then((valid) => { if (valid) onOpenOrder(String(id)); });
  });
  await PushNotifications.register(); await registered;
  }
  catch (error) { await PushNotifications.removeAllListeners(); throw error; }
  finally { clearTimeout(timeout); }
  return true;
}

export async function setOrderNotifications(enabled: boolean, onOpenOrder: (orderId: string) => void) {
  if (!enabled) {
    await setItem("notificationsEnabled", "0");
    if (isNative() && APP_CONFIG.pushEnabled) {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      await PushNotifications.unregister();
      await PushNotifications.removeAllListeners();
    }
    await removeItem("pushToken");
    return;
  }
  // Live alerts from the server work everywhere; Firebase push is added on top when ready.
  await setItem("notificationsEnabled", "1");
  if (!isNative() || !APP_CONFIG.pushEnabled) return;
  try {
    if (!(await initPush(onOpenOrder))) throw new Error("إذن الإشعارات مرفوض. فعّله من إعدادات الموبايل وحاول تاني.");
  } catch (error) {
    await setItem("notificationsEnabled", "0");
    throw error;
  }
}

export async function scanBarcode(): Promise<string | null> {
  if (!isNative()) return null;
  const { BarcodeScanner } = await import("@capacitor-mlkit/barcode-scanning");
  if (!(await BarcodeScanner.isSupported()).supported) throw new Error("مسح الباركود غير مدعوم على الجهاز ده.");
  if (Capacitor.getPlatform() === "android") {
    if (!(await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable()).available) {
      await BarcodeScanner.installGoogleBarcodeScannerModule();
      if (!(await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable()).available)
        throw new Error("جاري تجهيز ماسح الباركود. اتأكد من الإنترنت وحاول تاني بعد شوية.");
    }
  } else {
    const p = await BarcodeScanner.requestPermissions();
    if (p.camera !== "granted" && p.camera !== "limited") throw new Error("اسمح باستخدام الكاميرا من إعدادات الموبايل لمسح الباركود.");
  }
  const { barcodes } = await BarcodeScanner.scan();
  return barcodes[0]?.rawValue ?? null;
}
