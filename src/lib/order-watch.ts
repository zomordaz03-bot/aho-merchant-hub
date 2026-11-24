import { type Order } from "./api";
import { getItem, setItem } from "./storage";
import { getInbox, saveInbox, isNative } from "./native";
import { subscribeResource } from "./store-resource";
import { shouldRing } from "./merchant-extras";

/** Returns pending orders not seen before. First run only records ids (no alert flood). */
export function diffNewPending(orders: Order[], seen: Set<string> | null) {
  const pending = orders.filter((o) => o.status === "pending").map((o) => o._id);
  if (!seen) return { fresh: [] as string[], next: new Set(pending) };
  const fresh = pending.filter((id) => !seen.has(id));
  return { fresh, next: new Set([...seen, ...pending]) };
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.4, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + t + 0.3);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
    setTimeout(() => void ctx.close(), 1200);
  } catch { /* */ }
}

/** Direct-from-server watcher: polls orders while the app is open and alerts on new ones. */
export function startOrderWatch(onNew: (orders: Order[]) => void) {
  let seen: Set<string> | null = null;
  let stopped = false;
  let ringing = false;
  const alarm = window.setInterval(() => { if (ringing && !document.hidden) beep(); }, 4000);
  let processing = false;
  const tick = async (orders: Order[]) => {
    if (stopped || processing || document.hidden || (await getItem("notificationsEnabled")) !== "1") { ringing = false; return; }
    processing = true;
    try {

      const { fresh, next } = diffNewPending(orders, seen);
      seen = next;
      ringing = shouldRing(orders, (await getItem("loudAlarm")) !== "0" && (await getItem("sound")) !== "0");
      if (!fresh.length) return;
      const list = orders.filter((o) => fresh.includes(o._id));
      if ((await getItem("sound")) !== "0") beep();
      if (isNative()) { try { const { Haptics } = await import("@capacitor/haptics"); await Haptics.vibrate({ duration: 800 }); } catch { /* */ } }
      else navigator.vibrate?.([300, 150, 300]);
      const inbox = await getInbox();
      list.forEach((o) => inbox.unshift({ id: `poll-${o._id}`, title: "طلب جديد", body: `طلب رقم ${o.orderNumber}`, date: new Date().toISOString(), read: false, orderId: o._id }));
      await saveInbox(inbox);
      onNew(list);
    } catch { ringing = false; } finally { processing = false; }
  };
  const unsubscribe = subscribeResource("/store/orders", (s) => {
    if (s.error) ringing = false;
    window.dispatchEvent(new CustomEvent("order-connection", { detail: s.error?.message ?? "" }));
    if (!s.error && Array.isArray(s.data)) void tick(s.data as Order[]);
  });
  return () => { stopped = true; unsubscribe(); window.clearInterval(alarm); };
}
export { setItem };
