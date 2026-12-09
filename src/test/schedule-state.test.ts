import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/merchant-pro", async (original) => ({ ...await original<typeof import("@/lib/merchant-pro")>(), getSchedule: mocks.read, saveSchedule: mocks.save }));
import { defaultSchedule } from "@/lib/merchant-pro";
import { parseScheduleRead, readScheduleState, saveScheduleConfirmed } from "@/lib/schedule-state";

describe("first-time opening hours", () => {
  beforeEach(() => { mocks.read.mockReset(); mocks.save.mockReset().mockResolvedValue(undefined); });
  it("offers seven unsaved days from 10:00 to 23:00 after a confirmed empty schedule", () => {
    const result = parseScheduleRead({ auto: true, days: [], holidays: [] });
    expect(result.isDraft).toBe(true);
    expect(result.schedule.days).toEqual(Array.from({ length: 7 }, (_, day) => ({ day, open: "10:00", close: "23:00", closed: false })));
  });
  it("accepts explicitly successful no-record envelopes without pretending they are saved", () => {
    expect(parseScheduleRead({ ok: true, data: null }).isDraft).toBe(true);
  });
  it("preserves saved hours and holidays without replacing them with defaults", () => {
    const saved = { ...defaultSchedule(), auto: false, holidays: ["2026-12-25"] };
    saved.days[0] = { day: 0, open: "08:00", close: "18:00", closed: true };
    expect(parseScheduleRead(saved)).toEqual({ schedule: saved, isDraft: false });
  });
  it.each([null, {}, [], { ok: false, data: null }, { auto: true, days: "invalid", holidays: [] }, { ...defaultSchedule(), days: [{ day: 0, open: "99:00", close: "23:00", closed: false }] }])("rejects malformed or failed replies rather than inventing hours: %j", (value) => {
    expect(() => parseScheduleRead(value)).toThrow();
  });
  it("does not offer defaults when the authenticated read fails", async () => {
    mocks.read.mockRejectedValue(new Error("offline"));
    await expect(readScheduleState()).rejects.toThrow("offline");
  });
  it("saves edited times and holidays and confirms them through a fresh read", async () => {
    const draft = defaultSchedule(); draft.days[0] = { day: 0, open: "09:30", close: "20:00", closed: false }; draft.holidays = ["2026-12-25"];
    mocks.read.mockResolvedValue(draft);
    await saveScheduleConfirmed(draft);
    expect(mocks.save).toHaveBeenCalledWith(draft);
    expect(mocks.read).toHaveBeenCalledTimes(1);
  });
  it("does not confirm success when the server still returns no saved hours", async () => {
    mocks.read.mockResolvedValue({ auto: true, days: [], holidays: [] });
    await expect(saveScheduleConfirmed(defaultSchedule())).rejects.toThrow();
  });
  it("does not confirm success when saved hours differ or saving fails", async () => {
    mocks.read.mockResolvedValue({ ...defaultSchedule(), auto: false });
    await expect(saveScheduleConfirmed(defaultSchedule())).rejects.toThrow();
    mocks.read.mockClear(); mocks.save.mockRejectedValue(new Error("offline"));
    await expect(saveScheduleConfirmed(defaultSchedule())).rejects.toThrow("offline");
    expect(mocks.read).not.toHaveBeenCalled();
  });
});