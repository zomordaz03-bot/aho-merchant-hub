import { storeApi, type Order } from "./api";
import { getItem, setItem } from "./storage";
import { getInbox, saveInbox, isNative } from "./native";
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
  } catch { /* */ }
}

/** Direct-from-server watcher: polls orders while the app is open and alerts on new ones. */
export function startOrderWatch(onNew: (orders: Order[]) => void, intervalMs = 15000) {
  let seen: Set<string> | null = null;
  let stopped = false;
  let ringing = false;
  const alarm = window.setInterval(() => { if (ringing && !document.hidden) beep(); }, 4000);
  const tick = async () => {
    if (stopped || document.hidden || (await getItem("notificationsEnabled")) !== "1") return;
    try {
      const res = await storeApi<{ data?: Order[] } | Order[]>("/store/orders");
      const orders = Array.isArray(res) ? res : res.data ?? [];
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
    } catch { /* offline or session issue: retry next tick */ }
  };
  void tick();
  const id = window.setInterval(tick, intervalMs);
  return () => { stopped = true; window.clearInterval(id); window.clearInterval(alarm); };
}
export { setItem };
