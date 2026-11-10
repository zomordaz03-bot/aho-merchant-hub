import { Preferences } from "@capacitor/preferences";
export async function getItem(key: string) {
  try { return (await Preferences.get({ key })).value; } catch { return null; }
}
export async function setItem(key: string, value: string) {
  try { await Preferences.set({ key, value }); } catch { /* ignore */ }
}
export async function removeItem(key: string) {
  try { await Preferences.remove({ key }); } catch { /* ignore */ }
}
