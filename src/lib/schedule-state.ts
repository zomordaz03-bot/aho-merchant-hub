import { defaultSchedule, getSchedule, saveSchedule, type Schedule } from "./merchant-pro";

/** Only a successful, explicit empty record may become an unsaved draft. */
export function parseScheduleRead(value: unknown): { schedule: Schedule; isDraft: boolean } {
  const invalid = () => new Error("تعذر تحميل مواعيد المحل.");
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw invalid();
  const row = value as Record<string, unknown>;
  if (row["ok"] === false || row["success"] === false) throw invalid();
  // storeApi preserves successful data:null envelopes instead of unwrapping null.
  if (row["data"] === null && (row["ok"] === true || row["success"] === true)) {
    return { schedule: defaultSchedule(), isDraft: true };
  }
  const days = row["days"];
  const holidays = row["holidays"];
  if (!Array.isArray(days) || typeof row["auto"] !== "boolean" || !Array.isArray(holidays) || !holidays.every((h: unknown) => typeof h === "string" && /^\d{4}-\d{2}-\d{2}$/.test(h))) throw invalid();
  if (days.length === 0) return { schedule: { ...defaultSchedule(), auto: row["auto"], holidays: [...holidays] }, isDraft: true };
  const seen = new Set<number>();
  const parsed = days.map((value: unknown) => {
    if (typeof value !== "object" || value === null) throw invalid();
    const d = value as Record<string, unknown>;
    const day = d["day"], open = d["open"], close = d["close"], closed = d["closed"];
    const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6 || seen.has(day) || typeof open !== "string" || !time.test(open) || typeof close !== "string" || !time.test(close) || typeof closed !== "boolean") throw invalid();
    seen.add(day);
    return { day, open, close, closed };
  });
  return { schedule: { auto: row["auto"], days: parsed, holidays: [...holidays] }, isDraft: false };
}

export const readScheduleState = async () => parseScheduleRead(await getSchedule());

export async function saveScheduleConfirmed(schedule: Schedule) {
  await saveSchedule(schedule);
  const saved = await readScheduleState();
  const canonical = (s: Schedule) => JSON.stringify({ auto: s.auto, days: [...s.days].sort((a, b) => a.day - b.day), holidays: [...s.holidays].sort() });
  if (saved.isDraft || canonical(saved.schedule) !== canonical(schedule)) throw new Error("تعذر تأكيد حفظ المواعيد. حاول تاني.");
}