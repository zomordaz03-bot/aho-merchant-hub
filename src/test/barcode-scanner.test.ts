import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  native: vi.fn(), platform: vi.fn(), supported: vi.fn(), available: vi.fn(), install: vi.fn(), permissions: vi.fn(), scan: vi.fn(),
}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: mocks.native, getPlatform: mocks.platform } }));
vi.mock("@capacitor-mlkit/barcode-scanning", () => ({ BarcodeScanner: {
  isSupported: mocks.supported, isGoogleBarcodeScannerModuleAvailable: mocks.available,
  installGoogleBarcodeScannerModule: mocks.install, requestPermissions: mocks.permissions, scan: mocks.scan,
} }));
vi.mock("@/lib/storage", () => ({ getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() }));
import { scanBarcode } from "@/lib/native";

describe("merchant barcode scanner", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.native.mockReturnValue(true); mocks.platform.mockReturnValue("android");
    mocks.supported.mockResolvedValue({ supported: true }); mocks.available.mockResolvedValue({ available: true });
    mocks.permissions.mockResolvedValue({ camera: "granted" }); mocks.scan.mockResolvedValue({ barcodes: [{ rawValue: "1234567890123" }] });
  });
  it("reads Android barcodes without an unnecessary camera permission gate", async () => {
    expect(await scanBarcode()).toBe("1234567890123");
    expect(mocks.permissions).not.toHaveBeenCalled(); expect(mocks.scan).toHaveBeenCalledTimes(1);
  });
  it("installs a missing Android scanner module before scanning", async () => {
    mocks.available.mockResolvedValueOnce({ available: false }).mockResolvedValueOnce({ available: true });
    expect(await scanBarcode()).toBe("1234567890123"); expect(mocks.install).toHaveBeenCalledTimes(1);
  });
  it("reports an unfinished module download instead of silently failing", async () => {
    mocks.available.mockResolvedValue({ available: false });
    await expect(scanBarcode()).rejects.toThrow("جاري تجهيز ماسح الباركود"); expect(mocks.scan).not.toHaveBeenCalled();
  });
  it("reports denied iOS camera permission instead of returning an empty success", async () => {
    mocks.platform.mockReturnValue("ios"); mocks.permissions.mockResolvedValue({ camera: "denied" });
    await expect(scanBarcode()).rejects.toThrow("اسمح باستخدام الكاميرا"); expect(mocks.scan).not.toHaveBeenCalled();
  });
  it("reports unsupported devices without opening a scanner", async () => {
    mocks.supported.mockResolvedValue({ supported: false });
    await expect(scanBarcode()).rejects.toThrow("غير مدعوم"); expect(mocks.scan).not.toHaveBeenCalled();
  });
  it("does not load a native scanner in the browser", async () => {
    mocks.native.mockReturnValue(false); expect(await scanBarcode()).toBeNull(); expect(mocks.supported).not.toHaveBeenCalled();
  });
});