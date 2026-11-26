import { Capacitor } from "@capacitor/core";
const sensitive = new Set(["session", "deletionTicket", "pushToken", "inbox"]);
let secureInit: Promise<{ vault: typeof import("@aparajita/capacitor-secure-storage")["SecureStorage"] }> | undefined;
async function preferences() { return import("@capacitor/preferences"); }
async function secure() {
  secureInit ??= (async () => {
    const { SecureStorage, KeychainAccess } = await import("@aparajita/capacitor-secure-storage");
    await SecureStorage.setKeyPrefix("aho.merchant.");
    await SecureStorage.setSynchronize(false);
    await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
    return { vault: SecureStorage }; // Do not await a Capacitor proxy: its synthetic then method is not a promise.
  })().catch((error: unknown) => { secureInit = undefined; throw error; });
  return secureInit;
}
export async function getItem(key: string) {
  if (!sensitive.has(key)) return (await (await preferences()).Preferences.get({ key })).value;
  if (!Capacitor.isNativePlatform()) {
    if (typeof window === "undefined") return null;
    // Never migrate durable browser bearer tokens into another durable store.
    await (await preferences()).Preferences.remove({ key });
    return window.sessionStorage.getItem(`aho.${key}`);
  }
  const { vault } = await secure();
  const value = await vault.get(key);
  if (typeof value === "string") { await (await preferences()).Preferences.remove({ key }); return value; }
  const old = (await (await preferences()).Preferences.get({ key })).value;
  if (old) {
    await vault.set(key, old); // Delete the legacy copy only after successful encryption.
    await (await preferences()).Preferences.remove({ key });
  }
  return old;
}
export async function setItem(key: string, value: string) {
  if (!sensitive.has(key)) { await (await preferences()).Preferences.set({ key, value }); return; }
  if (Capacitor.isNativePlatform()) await (await secure()).vault.set(key, value);
  else if (typeof window !== "undefined") window.sessionStorage.setItem(`aho.${key}`, value);
  else throw new Error("Secure session storage is unavailable");
  await (await preferences()).Preferences.remove({ key });
}
export async function removeItem(key: string) {
  if (key === "session") {
    for (const item of sensitive) if (item !== "session") await removeItem(item); // Sequential native vault writes avoid lost deletes.
  }
  if (sensitive.has(key)) {
    if (Capacitor.isNativePlatform()) await (await secure()).vault.remove(key);
    else if (typeof window !== "undefined") window.sessionStorage.removeItem(`aho.${key}`);
  }
  await (await preferences()).Preferences.remove({ key });
  if (key === "session" && typeof window !== "undefined") window.dispatchEvent(new Event("merchant-session-cleared"));
}
