import { storeApi, type OrderDetail } from "./api";

export function pickupPin(value: string): string {
  const pin = value.trim().replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (!/^\d{4}$/.test(pin)) throw new Error("اكتب كود الاستلام المكوّن من ٤ أرقام.");
  return pin;
}
export const canConfirmPickup = (order: Pick<OrderDetail, "fulfillment" | "status" | "pickupConfirmation">) =>
  order.fulfillment === "pickup" && order.status === "ready" && order.pickupConfirmation?.enabled === true;

/** Proposed API contract: activate only when the server explicitly advertises support. */
export async function confirmPickup(order: OrderDetail, value: string, key: string) {
  if (!canConfirmPickup(order)) throw new Error("تأكيد الاستلام بالكود غير متاح حاليًا.");
  const pin = pickupPin(value);
  await storeApi(`/store/orders/${encodeURIComponent(order._id)}/confirm-pickup`, {
    method: "POST", headers: { "Idempotency-Key": key }, body: JSON.stringify({ pickupCode: pin }),
  });
  const saved = await storeApi<OrderDetail>(`/store/orders/${encodeURIComponent(order._id)}`);
  if (saved._id !== order._id || saved.fulfillment !== "pickup" || saved.status !== "delivered")
    throw new Error("تعذر تأكيد تسليم الطلب. حدّث الطلب قبل المحاولة تاني.");
  return saved;
}

/** Live WebView/browser stream avoids exposing cache roots through native FileProvider. */
export async function openLiveCamera(): Promise<MediaStream> {
  const { isNative } = await import("./native");
  if (isNative()) {
    const { BarcodeScanner } = await import("@capacitor-mlkit/barcode-scanning");
    const permission = await BarcodeScanner.requestPermissions();
    if (permission.camera !== "granted" && permission.camera !== "limited") throw new Error("تعذر فتح الكاميرا. اسمح باستخدامها وحاول تاني.");
  }
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
}