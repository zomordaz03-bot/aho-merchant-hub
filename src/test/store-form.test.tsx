import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn(), upload: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/api", () => ({ storeApi: mocks.read, updateProfile: mocks.save, uploadImage: mocks.upload, SessionExpired: class extends Error {} }));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ tx: (s: string) => s, te: (s: string) => s, lang: "ar" }) }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: () => React.ReactNode }) => ({ options }),
  useRouter: () => ({ history: { back: vi.fn() } }),
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
import { Route } from "@/routes/app.store";
import { clearResources, refreshResource, setResourcesPaused } from "@/lib/store-resource";

const initial = { name: "متجر المراجعة", description: "وصف محفوظ", address: "عنوان محفوظ", logo: "", cover: "", isOpen: true };
async function openForm() {
  const Component = Route.options.component;
  if (!Component) throw new Error("Missing store page");
  render(<Component />);
  await act(async () => { await refreshResource("/store/profile"); });
}
async function poll() { await act(async () => { await vi.advanceTimersByTimeAsync(60000); }); }

describe("store form background updates", () => {
  beforeEach(() => {
    vi.useFakeTimers(); clearResources(); setResourcesPaused(false);
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    mocks.read.mockReset().mockImplementation(async () => ({ ...initial }));
    mocks.save.mockReset().mockResolvedValue({});
    mocks.upload.mockReset().mockResolvedValue("https://example.com/new-logo.png");
  });
  afterEach(() => { cleanup(); clearResources(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it("preserves unsaved description and address through the minute poll", async () => {
    await openForm();
    fireEvent.change(screen.getByLabelText("وصف المحل"), { target: { value: "وصف جديد لم يحفظ" } });
    fireEvent.change(screen.getByLabelText("العنوان"), { target: { value: "عنوان جديد" } });
    await poll();
    expect(mocks.read).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("وصف المحل")).toHaveValue("وصف جديد لم يحفظ");
    expect(screen.getByLabelText("العنوان")).toHaveValue("عنوان جديد");
  });

  it("preserves an uploaded logo until the merchant saves it", async () => {
    await openForm();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      if (this.type !== "file") return;
      Object.defineProperty(this, "files", { value: [new File(["image"], "logo.png", { type: "image/png" })] });
      this.dispatchEvent(new Event("change"));
    });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "تغيير لوجو المحل" })); });
    await poll();
    expect(screen.getByAltText("لوجو المحل")).toHaveAttribute("src", "https://example.com/new-logo.png");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "حفظ بيانات المحل" })); });
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ logo: "https://example.com/new-logo.png" }));
  });

  it("refreshes untouched fields and resumes synchronization after a successful save", async () => {
    await openForm();
    mocks.read.mockResolvedValue({ ...initial, description: "تحديث من السيرفر" });
    await poll();
    expect(screen.getByLabelText("وصف المحل")).toHaveValue("تحديث من السيرفر");
    fireEvent.change(screen.getByLabelText("وصف المحل"), { target: { value: "وصف للحفظ" } });
    mocks.read.mockResolvedValue({ ...initial, description: "وصف للحفظ" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "حفظ بيانات المحل" })); });
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ description: "وصف للحفظ" }));
    mocks.read.mockResolvedValue({ ...initial, description: "تحديث بعد الحفظ" });
    await poll();
    expect(screen.getByLabelText("وصف المحل")).toHaveValue("تحديث بعد الحفظ");
  });

  it("keeps the draft dirty after a failed save", async () => {
    await openForm();
    fireEvent.change(screen.getByLabelText("وصف المحل"), { target: { value: "محاولة حفظ" } });
    mocks.save.mockRejectedValue(new Error("offline"));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "حفظ بيانات المحل" })); });
    await poll();
    expect(screen.getByLabelText("وصف المحل")).toHaveValue("محاولة حفظ");
  });

  it("does not discard edits made while a save is in flight", async () => {
    await openForm();
    let finish: (() => void) | undefined;
    mocks.save.mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    fireEvent.change(screen.getByLabelText("وصف المحل"), { target: { value: "نسخة للحفظ" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ بيانات المحل" }));
    fireEvent.change(screen.getByLabelText("وصف المحل"), { target: { value: "تعديل أثناء الحفظ" } });
    await act(async () => { finish?.(); });
    await poll();
    expect(screen.getByLabelText("وصف المحل")).toHaveValue("تعديل أثناء الحفظ");
  });
});