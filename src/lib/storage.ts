import { Capacitor } from "@capacitor/core";
const sensitive = new Set(["session", "deletionTicket", "pushToken", "inbox"]);
let secureInit: Promise<typeof import("@aparajita/capacitor-secure-storage")["SecureStorage"]> | undefined;
async function preferences() { return (await import("@capacitor/preferences")).Preferences; }
async function secure() {
  secureInit ??= (async () => {
    const { SecureStorage, KeychainAccess } = await import("@aparajita/capacitor-secure-storage");
    await SecureStorage.setKeyPrefix("aho.merchant.");
    await SecureStorage.setSynchronize(false);
    await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
    return SecureStorage;
  })().catch((error: unknown) => { secureInit = undefined; throw error; });
  return secureInit;
}
export async function getItem(key: string) {
  if (!sensitive.has(key)) return (await (await preferences()).get({ key })).value;
  if (!Capacitor.isNativePlatform()) {
    if (typeof window === "undefined") return null;
    // Never migrate durable browser bearer tokens into another durable store.
    await (await preferences()).remove({ key });
    return window.sessionStorage.getItem(`aho.${key}`);
  }
  const vault = await secure();
  const value = await vault.get(key);
  if (typeof value === "string") { await (await preferences()).remove({ key }); return value; }
  const old = (await (await preferences()).get({ key })).value;
  if (old) {
    await vault.set(key, old); // Delete the legacy copy only after successful encryption.
    await (await preferences()).remove({ key });
  }
  return old;
}
export async function setItem(key: string, value: string) {
  if (!sensitive.has(key)) { await (await preferences()).set({ key, value }); return; }
  if (Capacitor.isNativePlatform()) await (await secure()).set(key, value);
  else if (typeof window !== "undefined") window.sessionStorage.setItem(`aho.${key}`, value);
  else throw new Error("Secure session storage is unavailable");
  await (await preferences()).remove({ key });
}
export async function removeItem(key: string) {
  if (sensitive.has(key)) {
    if (Capacitor.isNativePlatform()) await (await secure()).remove(key);
    else if (typeof window !== "undefined") window.sessionStorage.removeItem(`aho.${key}`);
  }
  await (await preferences()).remove({ key });
  if (key === "session" && typeof window !== "undefined") window.dispatchEvent(new Event("merchant-session-cleared"));
}
