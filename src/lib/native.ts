import { Capacitor } from "@capacitor/core";
import { APP_CONFIG } from "@/config/app";
import { getItem, setItem } from "./storage";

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
  const { PushNotifications } = await import("@capacitor/push-notifications");
  const perm = await PushNotifications.requestPermissions();
  if (perm.receive !== "granted") return false;
  await PushNotifications.createChannel?.({
    id: "orders", name: "New orders", importance: 5, sound: "new_order", vibration: true, visibility: 1,
  }).catch(() => {});
  await PushNotifications.removeAllListeners();
  await PushNotifications.addListener("registration", async ({ value }) => {
    await setItem("pushToken", value);
    const { storeApi } = await import("./api");
    storeApi("/store/device-tokens", { method: "POST", body: JSON.stringify({ token: value, platform: Capacitor.getPlatform() }) }).catch(() => {});
  });
  const add = async (n: { id?: string; title?: string; body?: string; data?: Record<string, string> }) => {
    const items = await getInbox();
    items.unshift({ id: n.id || String(Date.now()), title: n.title || "", body: n.body || "", date: new Date().toISOString(), read: false, ...(n.data?.["orderId"] ? { orderId: String(n.data["orderId"]) } : {}) });
    await saveInbox(items);
  };
  await PushNotifications.addListener("pushNotificationReceived", (n) => { void add(n); void tap(); });
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    void add(notification);
    const id = notification.data?.orderId; if (id) onOpenOrder(String(id));
  });
  await PushNotifications.register();
  return true;
}

export async function setOrderNotifications(enabled: boolean, onOpenOrder: (orderId: string) => void) {
  if (!enabled) {
    if (isNative() && APP_CONFIG.pushEnabled) {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      await PushNotifications.unregister();
      await PushNotifications.removeAllListeners();
    }
    await setItem("notificationsEnabled", "0");
    return;
  }
  if (!isNative()) throw new Error("إشعارات الطلبات متاحة في نسخة الموبايل بعد تجهيز Firebase.");
  if (!APP_CONFIG.pushEnabled) throw new Error("Firebase لسه مش مربوط بنسخة الموبايل. التفعيل محتاج ملف إعداد أندرويد ونسخة جديدة من التطبيق.");
  await setItem("notificationsEnabled", "1");
  try {
    if (!(await initPush(onOpenOrder))) throw new Error("إذن الإشعارات مرفوض. فعّله من إعدادات الموبايل وحاول تاني.");
  } catch (error) {
    await setItem("notificationsEnabled", "0");
    throw error;
  }
}

export async function biometricAvailable() {
  if (!isNative()) return false;
  try { const { BiometricAuth } = await import("@aparajita/capacitor-biometric-auth"); return (await BiometricAuth.checkBiometry()).isAvailable; } catch { return false; }
}
export async function biometricVerify(reason: string) {
  try {
    const { BiometricAuth } = await import("@aparajita/capacitor-biometric-auth");
    await BiometricAuth.authenticate({ reason, allowDeviceCredential: true });
    return true;
  } catch { return false; }
}

export async function scanBarcode(): Promise<string | null> {
  if (!isNative()) return null;
  const { BarcodeScanner } = await import("@capacitor-mlkit/barcode-scanning");
  const p = await BarcodeScanner.requestPermissions();
  if (p.camera !== "granted" && p.camera !== "limited") return null;
  const { barcodes } = await BarcodeScanner.scan();
  return barcodes[0]?.rawValue ?? null;
}
