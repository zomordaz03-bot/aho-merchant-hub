import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "test" ? [] : sources(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("smaller Android app", () => {
  it("never uses the bundled ML Kit scanner whose native library the build leaves out", () => {
    const code = sources("src").map((f) => readFileSync(f, "utf8")).join("\n");
    expect(code).not.toMatch(/BarcodeScanner\.(startScan|readBarcodesFromImage)/);
    const gradle = readFileSync("android/app/build.gradle", "utf8");
    expect(gradle).toContain("libbarhopper_v3.so");
    expect(gradle).toContain("abiFilters 'arm64-v8a', 'armeabi-v7a'");
  });
});
