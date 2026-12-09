import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ api: vi.fn(), navigate: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/api", () => ({
  storeApi: mocks.api,
  SessionExpired: class extends Error {},
  egp: (value: number) => String(value),
}));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ tx: (s: string) => s, te: (s: string) => s, lang: "ar" }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));

import { OrderChat } from "@/components/OrderTools";
import { clearResources, refreshResource, setResourcesPaused } from "@/lib/store-resource";

const path = "/store/orders/order%2F1/messages";

describe("customer and merchant order chat", () => {
  beforeEach(() => {
    clearResources();
    setResourcesPaused(false);
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    mocks.api.mockReset();
    mocks.error.mockReset();
  });
  afterEach(() => {
    cleanup();
    clearResources();
    vi.restoreAllMocks();
  });

  it("reads messages and sends trimmed text to the same order endpoint", async () => {
    mocks.api.mockImplementation(async (_path: string, init?: RequestInit) => init?.method === "POST"
      ? { _id: "m1", from: "store", text: "Hello", at: "2026-12-08T14:00:00Z" }
      : [{ _id: "m1", from: "store", text: "Hello", at: "2026-12-08T14:00:00Z" }]);
    render(<OrderChat id="order/1" />);
    await act(async () => { await refreshResource(path); });

    fireEvent.change(screen.getByLabelText("رسالة للعميل"), { target: { value: "  Hello  " } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "ابعت" })); });

    expect(mocks.api).toHaveBeenCalledWith(path, { method: "POST", body: JSON.stringify({ text: "Hello" }) });
    expect(await screen.findByText("Hello")).toBeInTheDocument();
    expect(screen.getByLabelText("رسالة للعميل")).toHaveValue("");
  });

  it("locks duplicate sends while the first message is still sending", async () => {
    let finish: (() => void) | undefined;
    mocks.api.mockImplementation((_path: string, init?: RequestInit) => {
      if (init?.method !== "POST") return Promise.resolve([]);
      return new Promise((resolve) => { finish = () => resolve({ _id: "m1", from: "store", text: "Once", at: "2026-12-08T14:00:00Z" }); });
    });
    render(<OrderChat id="order/1" />);
    await act(async () => { await refreshResource(path); });
    fireEvent.change(screen.getByLabelText("رسالة للعميل"), { target: { value: "Once" } });
    const button = screen.getByRole("button", { name: "ابعت" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.api.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === "POST")).toHaveLength(1);
    await act(async () => { finish?.(); });
  });

  it("offers a real retry after a message-list failure", async () => {
    mocks.api.mockRejectedValueOnce(new Error("تعذر الاتصال بالسيرفر.")).mockResolvedValue([]);
    render(<OrderChat id="order/1" />);
    await act(async () => { await refreshResource(path); });
    expect(screen.getByText("تعذر الاتصال بالسيرفر.")).toBeInTheDocument();

    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "حاول تاني" })); });
    expect(await screen.findByText("مفيش رسايل لسه.")).toBeInTheDocument();
  });
});
