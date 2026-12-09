import type { ReactNode } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), navigate: vi.fn(), paused: vi.fn(), watch: vi.fn(), native: vi.fn(), listener: vi.fn(), remove: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: { component: () => ReactNode }) => ({ options }), useNavigate: () => mocks.navigate, Outlet: () => null }));
vi.mock("@/lib/storage", () => ({ getItem: mocks.read, setItem: mocks.write }));
vi.mock("@/lib/native", () => ({ isNative: mocks.native, initPush: vi.fn().mockResolvedValue(false) }));
vi.mock("@capacitor/app", () => ({ App: { addListener: mocks.listener } }));
vi.mock("@/lib/store-resource", () => ({ setResourcesPaused: mocks.paused }));
vi.mock("@/lib/order-watch", () => ({ startOrderWatch: mocks.watch }));
vi.mock("@/lib/merchant-pro", () => ({ checkUpdate: vi.fn().mockResolvedValue({ required: false }) }));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ t: (key: string) => key, tx: (value: string) => value, te: (value: string) => value, lang: "en" }) }));
vi.mock("@/components/TabBar", () => ({ TabBar: () => null }));
import { Route } from "@/routes/app";

const session = JSON.stringify({ user: { role: "store", id: "test-store" }, tokens: { accessToken: "test-access", refreshToken: "test-refresh" } });
async function openApp() {
  const Component = Route.options.component;
  if (!Component) throw new Error("Missing merchant app layout");
  await act(async () => { render(<Component />); });
}
describe("merchant app startup and resume without biometric lock", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.native.mockReturnValue(false);
    mocks.read.mockImplementation(async (key: string) => key === "session" ? session : key === "biometric" ? "1" : new Date().toDateString());
    mocks.write.mockResolvedValue(undefined); mocks.watch.mockReturnValue(vi.fn());
    mocks.listener.mockResolvedValue({ remove: mocks.remove });
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  it("starts order watching with an old enabled biometric preference without reading that preference", async () => {
    await openApp();
    expect(mocks.watch).toHaveBeenCalledTimes(1);
    expect(mocks.read).not.toHaveBeenCalledWith("biometric");
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.paused).toHaveBeenLastCalledWith(false);
  });
  it("pauses reads in the background and resumes immediately on visibility return", async () => {
    await openApp();
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(mocks.paused).toHaveBeenLastCalledWith(true);
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(mocks.paused).toHaveBeenLastCalledWith(false);
    expect(mocks.read).not.toHaveBeenCalledWith("biometric");
  });
  it("resumes native app-state events without a second authentication prompt", async () => {
    mocks.native.mockReturnValue(true); await openApp();
    const call = mocks.listener.mock.calls[0];
    const handler: unknown = call?.[1];
    if (typeof handler !== "function") throw new Error("Missing native app-state listener");
    await act(async () => { handler({ isActive: false }); });
    expect(mocks.paused).toHaveBeenLastCalledWith(true);
    await act(async () => { handler({ isActive: true }); });
    expect(mocks.paused).toHaveBeenLastCalledWith(false);
    expect(mocks.read).not.toHaveBeenCalledWith("biometric");
  });
  it("still requires the ordinary merchant session before order watching", async () => {
    mocks.read.mockResolvedValue(null); await openApp();
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/login", replace: true });
    expect(mocks.watch).not.toHaveBeenCalled();
  });
});